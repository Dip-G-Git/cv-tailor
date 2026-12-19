import { CATEGORY_WEIGHTS, categoryScores, runChecks, weightedOverall } from "./cvChecks";
import { jdMatchScore, jdRequirements } from "./jdMatch";
import type { JDProfile, ScoreReport, TailoredCV } from "./schemas";

/**
 * Score report built only from deterministic checks: no AI call, so it costs nothing.
 * CV score = weighted categories from the recruiter/ATS checks.
 * JD match = share of JD skills and keywords found in the CV.
 */
export function buildRuleScore(cv: TailoredCV, jd: JDProfile): ScoreReport {
  const checks = runChecks(cv, jd);
  const det = categoryScores(checks);
  const categories = Object.keys(CATEGORY_WEIGHTS).map((name) => {
    const failing = checks.filter((c) => c.category === name && !c.pass);
    return {
      name,
      score: det[name] ?? 0,
      note: failing.length ? `Needs work: ${failing.map((c) => c.label.toLowerCase()).join("; ")}` : "All checks pass",
    };
  });
  const match = jdMatchScore(cv, jd);
  const requirements = jdRequirements(jd);
  const gaps = requirements.map((requirement) =>
    match.matched.includes(requirement)
      ? { requirement, status: "met" as const, evidence: "Found in CV", suggestion: "Already covered." }
      : {
          requirement,
          status: "missing" as const,
          evidence: "Not found",
          suggestion: "Add only if you have this experience. Otherwise leave it out.",
        },
  );
  const overall = weightedOverall(categories);
  const passed = checks.filter((c) => c.pass).length;
  return {
    overall,
    jdMatch: match.score,
    jdMatched: match.matched,
    jdMissing: match.missing,
    verdict: `CV score ${overall}/100. JD match ${match.score}%. ${passed} of ${checks.length} checks pass.`,
    categories,
    gaps,
    topFixes: checks.filter((c) => !c.pass).slice(0, 5).map((c) => `${c.label}: ${c.detail}`),
    checks,
  };
}
