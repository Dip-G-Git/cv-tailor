import { z } from "zod";
import { ANON_PREFIX, isAnonymous, requireUserOrAnonymous } from "@/lib/anonymous";
import { claimAnonymousCv } from "@/lib/anonymousLimits";
import { errorResponse } from "@/lib/apiError";
import { callStructured } from "@/lib/llm";
import { modelsFor, releasePremiumCv } from "@/lib/plans";
import { buildGenerateUserMessage, GENERATE_CV_SYSTEM } from "@/lib/prompts/generateCv";
import { rateLimit } from "@/lib/rateLimit";
import { jdRequirements, pruneSkillsToJd } from "@/lib/jdMatch";
import { enforceFidelity, validateCv } from "@/lib/rules";
import { CandidateProfileSchema, GeneratedCVSchema, JDProfileSchema, TailoredCVSchema } from "@/lib/schemas";
import { runChecks } from "@/lib/cvChecks";
import { buildFixupMessage, failingChecks, fixupProblems } from "@/lib/cvFixup";
import type { TailoredCV } from "@/lib/schemas";

/** Fix-up passes after the first draft. Each one only replaces the CV if it has fewer problems. */
const MAX_FIXUP_PASSES = 2;

const BodySchema = z.object({
  profile: CandidateProfileSchema,
  jd: JDProfileSchema,
  jdRaw: z.string().max(30_000),
  /** Tailor mode: the CV the user already has. Its layout is not sent to the model. */
  baseCv: TailoredCVSchema.optional(),
});

export async function POST(request: Request) {
  const user = await requireUserOrAnonymous(request);
  if ("error" in user) return user.error;
  const limited = rateLimit(request);
  if (limited) return limited;
  // Visitors without an account get a few CVs a day (see lib/anonymousLimits.ts).
  if (isAnonymous(user.userId)) {
    const capped = claimAnonymousCv(request, user.userId.slice(ANON_PREFIX.length));
    if (capped) return capped;
  }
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
      jdRequirements(jd),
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
    const finish = (draft: TailoredCV) => pruneSkillsToJd(enforceFidelity(draft, profile), jd, jdRaw).cv;
    let best = finish(cv);
    let bestChecks = runChecks(best, jd);
    let bestViolations = violations;

    // Fix-up passes: send back what still fails the checklist, and keep the result only if it has fewer problems.
    for (let pass = 0; pass < MAX_FIXUP_PASSES; pass++) {
      const problems = fixupProblems(best, jd, bestChecks, bestViolations);
      if (problems.length === 0) break;
      const bestScore = problems.length;
      let next: TailoredCV;
      try {
        next = finish(
          await callStructured({
            model: models.write,
            system: GENERATE_CV_SYSTEM,
            user: buildFixupMessage(baseMessage, best, problems),
            schema: GeneratedCVSchema,
          }),
        );
      } catch {
        // A failed fix-up keeps the draft the user would otherwise have got.
        break;
      }
      const nextViolations = validateCv(next, profile);
      const nextChecks = runChecks(next, jd);
      const nextScore = fixupProblems(next, jd, nextChecks, nextViolations).length;
      if (nextScore >= bestScore) break;
      best = next;
      bestChecks = nextChecks;
      bestViolations = nextViolations;
    }

    const warnings = [...bestViolations, ...failingChecks(bestChecks)];
    return Response.json({ cv: best, warnings });
  } catch (err) {
    // The generation failed, so give back the free month's Sonnet CV.
    if (premiumMonth) await releasePremiumCv(user.userId, premiumMonth).catch(() => undefined);
    return errorResponse(err);
  }
}
