import { stripBold } from "./layout";
import { termPresent } from "./termMatch";
import type { CandidateProfile, CheckResult, JDProfile, TailoredCV } from "./schemas";

/** Weights of the overall score. Rule-based checks feed the four measurable categories. */
export const CATEGORY_WEIGHTS: Record<string, number> = {
  "ATS keywords": 0.2,
  "Skills fit": 0.25,
  "Experience relevance": 0.25,
  "Impact & metrics": 0.15,
  "Structure & ATS format": 0.1,
  "Language & clarity": 0.05,
};

const WEAK_STARTS = /^(responsible for|worked on|worked with|helped|assisted|duties|tasked with|involved in|participated in|handled|various|did)\b/i;
const FIRST_PERSON = /\b(i|my|me|myself)\b/i;
/** Big or fancy words that make a CV harder to read. Plain words are used instead ("used", "built", "led"). */
export const JARGON = [
  "leverage", "leveraged", "leveraging", "spearheaded", "spearhead", "utilize", "utilized", "utilise", "utilised",
  "synergy", "holistic", "paradigm", "robust", "seamless", "seamlessly", "cutting-edge", "best-in-class",
  "transformative", "impactful", "innovative", "architected", "facilitated", "endeavor", "myriad", "game-changer",
];

export const CLICHES = [
  "team player", "hard-working", "hardworking", "go-getter", "results-driven", "results-oriented", "detail-oriented",
  "self-motivated", "think outside the box", "synergy", "dynamic", "passionate", "proven track record", "go to person",
];

const words = (t: string) => t.trim().split(/\s+/).filter(Boolean);

/** Builds a CV from the raw profile so the "before" CV is checked the same way as the tailored one. */
export function profileToCv(p: CandidateProfile): TailoredCV {
  return {
    header: p.personal,
    headline: p.headlineTitle,
    summary: "",
    skills: [{ category: "Skills", items: [...p.skills.map((s) => s.name), ...(p.otherSkills ?? [])] }],
    experience: p.experience.map((e) => ({
      company: e.company,
      client: e.client,
      jobTitle: e.jobTitle,
      location: e.location,
      startDate: e.startDate,
      endDate: e.endDate,
      bullets: e.originalBullets.map((text) => ({ text, isQuantified: /\d/.test(text), source: "original" as const })),
    })),
    education: p.education,
    certifications: p.certifications,
    atsKeywordCoverage: { matched: [], missing: [] },
  };
}

export function cvText(cv: TailoredCV): string {
  return [
    cv.headline,
    cv.summary,
    ...cv.skills.flatMap((s) => [s.category, ...s.items]),
    ...cv.experience.flatMap((e) => [e.jobTitle, e.company, ...e.bullets.map((b) => b.text)]),
    ...(cv.customSections ?? []).flatMap((c) => [c.title, ...c.items]),
    ...cv.certifications.map((c) => c.name),
  ]
    .filter(Boolean)
    .join(" \n ")
    .toLowerCase();
}

/** Industry-standard CV hygiene checks (recruiter / ATS best practice). Pure and deterministic. */
export function runChecks(cv: TailoredCV, jd: JDProfile): CheckResult[] {
  const out: CheckResult[] = [];
  const add = (category: string, label: string, pass: boolean, detail: string) => out.push({ category, label, pass, detail });

  const bullets = cv.experience.flatMap((e) => e.bullets.map((b) => stripBold(b.text)));
  const text = cvText(cv);
  const h = cv.header;

  // ATS keywords
  const kws = [...new Set([...jd.mustHaveSkills, ...jd.keywords].map((k) => k.trim()).filter(Boolean))];
  const missing = kws.filter((k) => !termPresent(text, k));
  const covered = kws.length ? (kws.length - missing.length) / kws.length : 1;
  add("ATS keywords", "JD keywords present (target 85%+)", covered >= 0.85, `${Math.round(covered * 100)}% covered${missing.length ? `; missing: ${missing.slice(0, 8).join(", ")}` : ""}`);
  const mustMissing = jd.mustHaveSkills.filter((k) => !termPresent(text, k));
  add("ATS keywords", "All must-have skills appear", mustMissing.length === 0, mustMissing.length ? `Missing: ${mustMissing.join(", ")}` : "All present");
  const titleWords = words(jd.jobTitle.toLowerCase()).filter((w) => w.length > 3);
  const head = `${cv.headline ?? ""} ${cv.summary}`.toLowerCase();
  add("ATS keywords", "Headline/summary mirrors the JD job title", titleWords.length === 0 || titleWords.some((w) => head.includes(w)), `JD title: ${jd.jobTitle || "n/a"}`);

  // Structure & ATS format
  const contactMissing = (["email", "phone", "linkedin", "location"] as const).filter((k) => !h[k]?.trim());
  add("Structure & ATS format", "Complete contact details", contactMissing.length === 0, contactMissing.length ? `Missing: ${contactMissing.join(", ")}` : "Email, phone, LinkedIn, location");
  add("Structure & ATS format", "Has summary", words(cv.summary).length > 0, "A 3-4 line summary is standard");
  add("Structure & ATS format", "Has skills section (8+ skills)", cv.skills.flatMap((s) => s.items).length >= 8, `${cv.skills.flatMap((s) => s.items).length} skills listed`);
  add("Structure & ATS format", "Education listed", cv.education.length > 0, `${cv.education.length} entr${cv.education.length === 1 ? "y" : "ies"}`);
  const badDates = cv.experience.filter((e) => !/\d{4}/.test(e.startDate) || !(/\d{4}/.test(e.endDate) || /present|current|now/i.test(e.endDate)));
  add("Structure & ATS format", "Every role has parseable dates", badDates.length === 0, badDates.length ? `Check dates for: ${badDates.map((e) => e.company).join(", ")}` : "OK");
  const total = words(text).length;
  add("Structure & ATS format", "Length 350-900 words (1-2 pages)", total >= 350 && total <= 900, `${total} words`);

  // Impact & metrics
  const quant = cv.experience.flatMap((e) => e.bullets).filter((b) => b.isQuantified).length;
  const share = bullets.length ? quant / bullets.length : 0;
  add("Impact & metrics", "2+ quantified achievements", quant >= 2, `${quant} of ${bullets.length} bullets quantified`);
  add("Impact & metrics", "Roughly 20-50% of bullets carry a metric", share >= 0.2 && share <= 0.5, `${Math.round(share * 100)}%`);
  const unmeasured = cv.experience.flatMap((e) => e.bullets).filter((b) => b.isQuantified && !b.metricMethod?.trim() && !/(measured|tracked|via|using|based on)/i.test(b.text));
  add("Impact & metrics", "Metrics state how they were measured", unmeasured.length === 0, unmeasured.length ? `${unmeasured.length} metric(s) without a measurement method` : "OK");
  const thin = cv.experience.filter((e, i) => e.bullets.length < (i === 0 ? 4 : 3));
  add("Impact & metrics", "Enough bullets per role (4+ latest, 3+ older)", thin.length === 0, thin.length ? `Thin: ${thin.map((e) => e.company).join(", ")}` : "OK");

  // Skills fit (rule-based, replaces the AI skills review)
  const must = jd.mustHaveSkills.map((s) => s.trim()).filter(Boolean);
  const mustHit = must.filter((k) => termPresent(text, k)).length;
  add("Skills fit", "Covers 80%+ of must-have skills", must.length === 0 || mustHit / must.length >= 0.8, `${mustHit} of ${must.length} must-have skills`);
  const nice = jd.niceToHaveSkills.map((s) => s.trim()).filter(Boolean);
  const niceHit = nice.filter((k) => termPresent(text, k)).length;
  add("Skills fit", "Covers 50%+ of nice-to-have skills", nice.length === 0 || niceHit / nice.length >= 0.5, `${niceHit} of ${nice.length} nice-to-have skills`);

  // Experience relevance (rule-based, replaces the AI experience review)
  const expText = bullets.join(" \n ").toLowerCase();
  const resp = jd.responsibilities.map((r) => r.trim()).filter(Boolean);
  const echoed = resp.filter((r) => {
    const ws = words(r.toLowerCase()).map((w) => w.replace(/[^a-z0-9+#]/g, "")).filter((w) => w.length > 4);
    return ws.length > 0 && ws.filter((w) => expText.includes(w)).length / ws.length >= 0.5;
  }).length;
  add("Experience relevance", "Bullets echo 50%+ of JD responsibilities", resp.length === 0 || echoed / resp.length >= 0.5, `${echoed} of ${resp.length} responsibilities echoed`);
  const latestTitle = (cv.experience[0]?.jobTitle ?? "").toLowerCase();
  add("Experience relevance", "Most recent role matches the JD title", titleWords.length === 0 || titleWords.some((w) => latestTitle.includes(w)), `Latest role: ${cv.experience[0]?.jobTitle || "n/a"}`);

  // Language & clarity
  const weak = bullets.filter((b) => WEAK_STARTS.test(b));
  add("Language & clarity", "Bullets start with strong action verbs", bullets.length > 0 && weak.length / bullets.length <= 0.1, `${weak.length} weak opener(s) like "Responsible for"`);
  const longOrShort = bullets.filter((b) => words(b).length < 8 || words(b).length > 32);
  add("Language & clarity", "Bullets are 8-32 words", bullets.length > 0 && longOrShort.length / bullets.length <= 0.15, `${longOrShort.length} too short/long`);
  const starts = new Map<string, number>();
  for (const b of bullets) {
    const w = words(b)[0]?.toLowerCase();
    if (w) starts.set(w, (starts.get(w) ?? 0) + 1);
  }
  const repeated = [...starts.entries()].filter(([, n]) => n > 2).map(([w]) => w);
  add("Language & clarity", "No verb opens more than 2 bullets", repeated.length === 0, repeated.length ? `Repeated: ${repeated.join(", ")}` : "Varied");
  add("Language & clarity", "No first-person pronouns", ![cv.summary, ...bullets].some((t) => FIRST_PERSON.test(t)), "Use implied subject");
  const clich = CLICHES.filter((c) => text.includes(c));
  add("Language & clarity", "No buzzwords/clichés", clich.length === 0, clich.length ? clich.join(", ") : "None found");
  const jargon = JARGON.filter((j) => termPresent(text, j));
  add("Language & clarity", "Plain English: no jargon or fancy words", jargon.length === 0, jargon.length ? `Replace: ${jargon.join(", ")}` : "None found");
  return out;
}

/** Share of passing checks per category, 0-100. */
export function categoryScores(checks: CheckResult[]): Record<string, number> {
  const by: Record<string, CheckResult[]> = {};
  for (const c of checks) (by[c.category] ??= []).push(c);
  return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round((v.filter((c) => c.pass).length / v.length) * 100)]));
}

export function weightedOverall(cats: { name: string; score: number }[]): number {
  let sum = 0;
  let w = 0;
  for (const c of cats) {
    const weight = CATEGORY_WEIGHTS[c.name] ?? 0;
    sum += c.score * weight;
    w += weight;
  }
  return w ? Math.round(sum / w) : 0;
}
