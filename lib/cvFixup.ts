import { jdMatchScore } from "./jdMatch";
import type { CheckResult, JDProfile, TailoredCV } from "./schemas";

/**
 * Checklist items a rewrite cannot fix. They depend on the candidate's own data (contact details,
 * dates, education, skills count, latest job title) or they conflict with a hard rule
 * (at most 2 quantified bullets per role, so the 20-50% metric share cannot pass without invented numbers).
 * They are reported to the user instead of sent back to the model.
 */
export const UNFIXABLE_CHECKS = new Set([
  "Complete contact details",
  "Every role has parseable dates",
  "Education listed",
  "Has skills section (8+ skills)",
  "Most recent role matches the JD title",
  "Roughly 20-50% of bullets carry a metric",
  "2+ quantified achievements",
]);

/** Failing checks that a rewrite can still fix. */
export function fixableFailures(checks: CheckResult[]): CheckResult[] {
  return checks.filter((c) => !c.pass && !UNFIXABLE_CHECKS.has(c.label));
}

/** The problems a fix-up pass must solve, as plain sentences. Empty when the CV is clean. */
export function fixupProblems(cv: TailoredCV, jd: JDProfile, checks: CheckResult[], violations: string[]): string[] {
  const failing = fixableFailures(checks);
  const problems = [...violations];
  const missing = jdMatchScore(cv, jd).missing;
  if (missing.length && failing.some((c) => c.category === "ATS keywords" || c.category === "Skills fit")) {
    problems.push(`These JD keywords are still missing from the CV: ${missing.join(", ")}. Add each one where the candidate's profile supports it, using the JD's exact wording. Skip any it does not support.`);
  }
  for (const c of failing) {
    problems.push(`Checklist item "${c.label}" fails (${c.detail}).`);
  }
  if (failing.some((c) => c.label.startsWith("Bullets echo")) && jd.responsibilities.length) {
    problems.push(`Reword bullets so they echo these JD responsibilities where the candidate's experience supports it: ${jd.responsibilities.join(" | ")}`);
  }
  return problems;
}

/** Checklist items that still fail, for the user to see. */
export function failingChecks(checks: CheckResult[]): string[] {
  return checks.filter((c) => !c.pass).map((c) => `${c.label}: ${c.detail}`);
}

/** The user message for a fix-up pass: the same context, the previous CV, and the problems to solve. */
export function buildFixupMessage(baseMessage: string, previous: TailoredCV, problems: string[]): string {
  return `${baseMessage}

<previous_attempt>
${JSON.stringify(previous)}
</previous_attempt>

The previous attempt does not pass the checks below. Fix each one and return the full corrected CV. Change only what these problems need and keep everything else.
${problems.map((p) => `- ${p}`).join("\n")}

Do not add any skill, tool, certification, degree or employer that is not in candidate_profile. Keep company names, client names, titles and dates exactly as they are.`;
}
