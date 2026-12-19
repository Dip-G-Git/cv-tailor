import { cvText } from "./cvChecks";
import type { JDProfile, TailoredCV } from "./schemas";

/**
 * Deterministic JD match: the share of the job description's requirements
 * (must-have and nice-to-have skills plus ATS keywords) that appear in the CV.
 * It is separate from the CV score. It never invents a match: a requirement
 * the CV does not mention counts as missing, so 100% means every requirement
 * is really in the CV.
 */

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whole-term match, so "java" does not match "javascript" and "c" does not match "c++". */
export function termPresent(haystack: string, term: string): boolean {
  const t = term.trim().toLowerCase();
  if (!t) return false;
  const re = new RegExp(`(?<![a-z0-9])${escapeRegExp(t)}(?![a-z0-9+#])`, "i");
  return re.test(haystack.toLowerCase());
}

/** Unique requirement terms from the JD, in the order they were given. */
export function jdRequirements(jd: JDProfile): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of [...jd.mustHaveSkills, ...jd.niceToHaveSkills, ...jd.keywords]) {
    const term = raw.trim();
    const key = term.toLowerCase();
    if (term.length < 2 || seen.has(key)) continue;
    seen.add(key);
    out.push(term);
  }
  return out;
}

export type JdMatch = {
  /** 0-100: requirements found in the CV / total requirements. */
  score: number;
  matched: string[];
  missing: string[];
};

export function jdMatchScore(cv: TailoredCV, jd: JDProfile): JdMatch {
  const text = cvText(cv);
  const reqs = jdRequirements(jd);
  const matched = reqs.filter((r) => termPresent(text, r));
  const missing = reqs.filter((r) => !termPresent(text, r));
  const score = reqs.length ? Math.round((matched.length / reqs.length) * 100) : 0;
  return { score, matched, missing };
}

/**
 * Removes skills that have nothing to do with the JD and puts the relevant
 * ones first. A skill is kept when it appears in the raw JD text or shares a
 * term with a JD requirement. Bullets and roles are not touched.
 */
export function pruneSkillsToJd(cv: TailoredCV, jd: JDProfile, rawJd: string): { cv: TailoredCV; removed: string[] } {
  const reqs = jdRequirements(jd);
  const removed: string[] = [];
  const relevant = (skill: string) =>
    termPresent(rawJd, skill) || reqs.some((r) => termPresent(r, skill) || termPresent(skill, r));

  const skills = cv.skills
    .map((group) => {
      const keep: string[] = [];
      const first: string[] = [];
      for (const item of group.items) {
        if (!item.trim()) continue;
        if (relevant(item)) first.push(item);
        else {
          removed.push(item);
          continue;
        }
        keep.push(item);
      }
      // Relevant skills first; order within each group is otherwise preserved.
      return { ...group, items: [...first, ...keep.filter((i) => !first.includes(i))] };
    })
    .filter((group) => group.items.length > 0);

  return { cv: { ...cv, skills }, removed };
}
