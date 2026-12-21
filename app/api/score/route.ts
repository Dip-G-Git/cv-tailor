import { z } from "zod";
import { requireUserOrAnonymous } from "@/lib/anonymous";
import { errorResponse } from "@/lib/apiError";
import { profileToCv } from "@/lib/cvChecks";
import { rateLimit } from "@/lib/rateLimit";
import { buildRuleScore } from "@/lib/ruleScore";
import { CandidateProfileSchema, JDProfileSchema, TailoredCVSchema } from "@/lib/schemas";

const BodySchema = z
  .object({
    /** Either the tailored CV or the original profile (before tailoring). */
    cv: TailoredCVSchema.optional(),
    profile: CandidateProfileSchema.optional(),
    jd: JDProfileSchema,
    jdRaw: z.string().max(30_000).optional(),
  })
  .refine((b) => b.cv || b.profile, "Provide a cv or a profile.");

/** Rule-based only: no AI call, so scoring costs nothing. Runs when the user asks for it. */
export async function POST(request: Request) {
  const user = await requireUserOrAnonymous(request);
  if ("error" in user) return user.error;
  const limited = rateLimit(request);
  if (limited) return limited;
  try {
    const { cv, profile, jd } = BodySchema.parse(await request.json());
    return Response.json({ report: buildRuleScore(cv ?? profileToCv(profile!), jd) });
  } catch (err) {
    return errorResponse(err);
  }
}
