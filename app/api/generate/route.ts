import { z } from "zod";
import { requireUser } from "@/lib/db/applications";
import { errorResponse } from "@/lib/apiError";
import { callStructured } from "@/lib/llm";
import { modelsFor, releasePremiumCv } from "@/lib/plans";
import { buildGenerateUserMessage, GENERATE_CV_SYSTEM } from "@/lib/prompts/generateCv";
import { rateLimit } from "@/lib/rateLimit";
import { pruneSkillsToJd } from "@/lib/jdMatch";
import { enforceFidelity, validateCv } from "@/lib/rules";
import { CandidateProfileSchema, GeneratedCVSchema, JDProfileSchema, TailoredCVSchema } from "@/lib/schemas";

const BodySchema = z.object({
  profile: CandidateProfileSchema,
  jd: JDProfileSchema,
  jdRaw: z.string().max(30_000),
  /** Tailor mode: the CV the user already has. Its layout is not sent to the model. */
  baseCv: TailoredCVSchema.optional(),
});

export async function POST(request: Request) {
  const user = await requireUser();
  if ("error" in user) return user.error;
  const limited = rateLimit(request);
  if (limited) return limited;
  let premiumMonth: string | null = null;
  try {
    const { profile, jd, jdRaw, baseCv } = BodySchema.parse(await request.json());
    if (profile.experience.length === 0) {
      return Response.json({ error: "Add at least one work experience entry." }, { status: 400 });
    }
    // After the rate limit and the input checks, so a request that is blocked or
    // rejected does not use up the free month's premium CV.
    const models = await modelsFor(user.userId, { cvGeneration: true });
    premiumMonth = models.premiumMonth;

    const baseMessage = buildGenerateUserMessage(
      JSON.stringify(profile, null, 2),
      JSON.stringify(jd, null, 2),
      jdRaw,
      baseCv ? JSON.stringify({ ...baseCv, layout: undefined }, null, 2) : undefined,
    );

    let cv = await callStructured({
      model: models.write,
      system: GENERATE_CV_SYSTEM,
      user: baseMessage,
      schema: GeneratedCVSchema,
    });
    let violations = validateCv(cv, profile);

    // One retry with the rule violations spelled out.
    if (violations.length > 0) {
      cv = await callStructured({
        model: models.write,
        system: GENERATE_CV_SYSTEM,
        user: `${baseMessage}

<previous_attempt>
${JSON.stringify(cv)}
</previous_attempt>

Your previous attempt broke these rules. Fix them and return the full corrected CV:
${violations.map((v) => `- ${v}`).join("\n")}`,
        schema: GeneratedCVSchema,
      });
      violations = validateCv(cv, profile);
    }

    // Unrelated skills are removed deterministically, so the result never depends on the model remembering.
    const { cv: pruned } = pruneSkillsToJd(enforceFidelity(cv, profile), jd, jdRaw);
    return Response.json({ cv: pruned, warnings: violations });
  } catch (err) {
    // The generation failed, so give back the free month's Sonnet CV.
    if (premiumMonth) await releasePremiumCv(user.userId, premiumMonth).catch(() => undefined);
    return errorResponse(err);
  }
}
