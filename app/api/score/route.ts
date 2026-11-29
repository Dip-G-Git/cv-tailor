import { z } from "zod";
import { requireUser } from "@/lib/db/applications";
import { errorResponse } from "@/lib/apiError";
import { callStructured } from "@/lib/llm";
import { categoryScores, profileToCv, runChecks, weightedOverall } from "@/lib/cvChecks";
import { rateLimit } from "@/lib/rateLimit";
import { buildScoreUserMessage, SCORE_SYSTEM } from "@/lib/prompts/score";
import { CandidateProfileSchema, JDProfileSchema, ScoreReportSchema, TailoredCVSchema } from "@/lib/schemas";

const BodySchema = z
  .object({
    /** Either the tailored CV or the original profile (before tailoring). */
    cv: TailoredCVSchema.optional(),
    profile: CandidateProfileSchema.optional(),
    jd: JDProfileSchema,
    jdRaw: z.string().max(30_000),
  })
  .refine((b) => b.cv || b.profile, "Provide a cv or a profile.");

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export async function POST(request: Request) {
  const user = await requireUser();
  if ("error" in user) return user.error;
  const limited = rateLimit(request);
  if (limited) return limited;
  try {
    const { cv, profile, jd, jdRaw } = BodySchema.parse(await request.json());
    const report = await callStructured({
      system: SCORE_SYSTEM,
      user: buildScoreUserMessage(JSON.stringify(cv ?? profile, null, 2), jdRaw, JSON.stringify(jd, null, 2)),
      schema: ScoreReportSchema,
      maxTokens: 6000,
    });
    // Blend the AI's judgement 50/50 with deterministic recruiter/ATS checks on the same CV.
    const checks = runChecks(cv ?? profileToCv(profile!), jd);
    const det = categoryScores(checks);
    const categories = report.categories.map((c) => {
      const d = det[c.name];
      return { ...c, score: clamp(d === undefined ? c.score : (c.score + d) / 2) };
    });
    return Response.json({
      report: {
        ...report,
        categories,
        overall: clamp(weightedOverall(categories)),
        aiOverall: clamp(report.overall),
        jdMatch: clamp(report.jdMatch),
        checks,
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
