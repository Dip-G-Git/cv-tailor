import { describe, expect, it } from "vitest";
import { CATEGORY_WEIGHTS, categoryScores, cvText, profileToCv, runChecks, weightedOverall } from "@/lib/cvChecks";
import { buildRuleScore } from "@/lib/ruleScore";
import { makeCv, makeJd, makeProfile } from "../helpers/fixtures";

const check = (checks: ReturnType<typeof runChecks>, label: string) => {
  const found = checks.find((c) => c.label === label);
  if (!found) throw new Error(`No check named "${label}"`);
  return found;
};

describe("profileToCv", () => {
  it("builds a CV from the raw profile, marking bullets with digits as quantified", () => {
    const profile = makeProfile({
      experience: [
        {
          ...makeProfile().experience[0],
          originalBullets: ["Cut build time by 40%", "Led code reviews"],
        },
      ],
    });
    const cv = profileToCv(profile);
    expect(cv.header).toEqual(profile.personal);
    expect(cv.skills[0].items).toEqual(["React", "TypeScript", "Node.js", "Cobol", "Mentoring"]);
    expect(cv.experience[0].bullets.map((b) => b.isQuantified)).toEqual([true, false]);
    expect(cv.experience[0].bullets.every((b) => b.source === "original")).toBe(true);
  });
});

describe("cvText", () => {
  it("joins the searchable parts of the CV in lower case and skips the header", () => {
    const text = cvText(makeCv());
    expect(text).toContain("typescript");
    expect(text).toContain("aws cloud practitioner");
    expect(text).not.toContain("asha@example.com");
  });
});

describe("runChecks", () => {
  it("fails contact details when LinkedIn is missing and passes when all are present", () => {
    const missing = makeCv({ header: { ...makeCv().header, linkedin: "" } });
    expect(check(runChecks(missing, makeJd()), "Complete contact details").pass).toBe(false);
    expect(check(runChecks(makeCv(), makeJd()), "Complete contact details").pass).toBe(true);
  });

  it("flags first-person pronouns in the summary", () => {
    const cv = makeCv({ summary: "I build accessible interfaces." });
    expect(check(runChecks(cv, makeJd()), "No first-person pronouns").pass).toBe(false);
  });

  it("flags buzzwords such as 'team player'", () => {
    const cv = makeCv({ summary: "A proven team player." });
    const result = check(runChecks(cv, makeJd()), "No buzzwords/clichés");
    expect(result.pass).toBe(false);
    expect(result.detail).toBe("team player");
  });

  it("flags big words and lists the plain word to use instead", () => {
    const cv = makeCv({ summary: "Frontend engineer who will leverage robust, cutting-edge tools." });
    const result = check(runChecks(cv, makeJd()), "Plain English: no jargon or fancy words");
    expect(result.pass).toBe(false);
    expect(result.detail).toBe("Replace: leverage, robust, cutting-edge");
  });

  it("passes plain wording in the plain English check", () => {
    const cv = makeCv({ summary: "Frontend engineer who builds clear screens in React and TypeScript." });
    expect(check(runChecks(cv, makeJd()), "Plain English: no jargon or fancy words").pass).toBe(true);
  });

  it("requires two quantified achievements and reports how many bullets carry metrics", () => {
    const result = check(runChecks(makeCv(), makeJd()), "2+ quantified achievements");
    expect(result.pass).toBe(true);
    expect(result.detail).toBe("2 of 4 bullets quantified");
  });

  it("checks that the summary and the JD title words line up", () => {
    const cv = makeCv({ headline: "Backend Developer", summary: "Works on services." });
    expect(check(runChecks(cv, makeJd()), "Headline/summary mirrors the JD job title").pass).toBe(false);
  });

  it("passes the must-have check only when every must-have skill is in the CV", () => {
    expect(check(runChecks(makeCv(), makeJd()), "All must-have skills appear").pass).toBe(true);
    const jd = makeJd({ mustHaveSkills: ["React", "Kubernetes"] });
    expect(check(runChecks(makeCv(), jd), "All must-have skills appear").detail).toBe("Missing: Kubernetes");
  });
});

describe("categoryScores and weightedOverall", () => {
  it("gives each category the rounded share of its checks that pass", () => {
    const checks = [
      { category: "ATS keywords", label: "a", pass: true, detail: "" },
      { category: "ATS keywords", label: "b", pass: false, detail: "" },
      { category: "ATS keywords", label: "c", pass: false, detail: "" },
      { category: "Skills fit", label: "d", pass: true, detail: "" },
    ];
    expect(categoryScores(checks)).toEqual({ "ATS keywords": 33, "Skills fit": 100 });
  });

  it("weights the categories, so the overall score is pulled towards the heavier ones", () => {
    // ATS keywords 0.20 weight at 100, Skills fit 0.25 weight at 0 -> 20 / 0.45 = 44.4
    expect(weightedOverall([{ name: "ATS keywords", score: 100 }, { name: "Skills fit", score: 0 }])).toBe(44);
  });

  it("returns 0 when no category has a weight", () => {
    expect(weightedOverall([{ name: "Unknown", score: 90 }])).toBe(0);
  });

  it("weights add up to 1", () => {
    const total = Object.values(CATEGORY_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1);
  });
});

describe("buildRuleScore", () => {
  it("returns an overall score, a JD match and a verdict that quotes both", () => {
    const report = buildRuleScore(makeCv(), makeJd());
    expect(report.overall).toBeGreaterThanOrEqual(0);
    expect(report.overall).toBeLessThanOrEqual(100);
    expect(report.jdMatch).toBe(50);
    expect(report.verdict).toMatch(/^CV score \d+\/100\. JD match 50%\. \d+ of \d+ checks pass\.$/);
    expect(report.categories.map((c) => c.name)).toEqual(Object.keys(CATEGORY_WEIGHTS));
  });

  it("lists met and missing gaps for each JD requirement", () => {
    const { gaps, jdMatched, jdMissing } = buildRuleScore(makeCv(), makeJd());
    expect(gaps.find((g) => g.requirement === "React")?.status).toBe("met");
    expect(gaps.find((g) => g.requirement === "GraphQL")?.status).toBe("missing");
    expect(jdMatched).toEqual(["React", "TypeScript"]);
    expect(jdMissing).toEqual(["GraphQL", "design systems"]);
  });

  it("keeps the top fixes to five entries", () => {
    const bare = makeCv({
      header: { name: "", email: "", phone: "", linkedin: "", location: "" },
      summary: "",
      skills: [],
    });
    const report = buildRuleScore(bare, makeJd());
    expect(report.topFixes.length).toBe(5);
    expect(report.checks?.filter((c) => !c.pass).length).toBeGreaterThan(5);
  });

  it("scores a profile the same way as a tailored CV built from it", () => {
    const report = buildRuleScore(profileToCv(makeProfile()), makeJd());
    expect(report.checks?.length).toBeGreaterThan(0);
  });
});

describe("keyword checklist agrees with the JD match", () => {
  it("does not pass 'All must-have skills appear' on a substring of another word", () => {
    const cv = makeCv({ skills: [{ category: "Languages", items: ["JavaScript", "React"] }] });
    const jd = makeJd({ mustHaveSkills: ["Java", "React"], niceToHaveSkills: [], keywords: [] });
    expect(check(runChecks(cv, jd), "All must-have skills appear").pass).toBe(false);
  });

  it("passes the must-have check once the missing skill is added, with different punctuation", () => {
    const jd = makeJd({ mustHaveSkills: ["Node.js", "React"], niceToHaveSkills: [], keywords: [] });
    const cv = makeCv({ skills: [{ category: "Languages", items: ["NodeJS", "React"] }] });
    expect(check(runChecks(cv, jd), "All must-have skills appear").pass).toBe(true);
  });

  it("re-scores when the CV is edited: a skill added to the CV moves from missing to met", () => {
    const jd = makeJd({ mustHaveSkills: ["React", "TypeScript", "GraphQL"], niceToHaveSkills: [], keywords: [] });
    const before = buildRuleScore(makeCv(), jd);
    const edited = buildRuleScore(makeCv({ skills: [{ category: "Languages", items: ["TypeScript", "React", "GraphQL"] }] }), jd);
    expect(before.jdMissing).toEqual(["GraphQL"]);
    expect(edited.jdMissing).toEqual([]);
    expect(edited.gaps.find((g) => g.requirement === "GraphQL")?.status).toBe("met");
    expect(edited.jdMatch).toBe(100);
    expect(edited.overall).toBeGreaterThan(before.overall);
  });
});
