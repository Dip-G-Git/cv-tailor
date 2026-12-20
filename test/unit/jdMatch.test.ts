import { describe, expect, it } from "vitest";
import { jdMatchScore, jdRequirements, pruneSkillsToJd, termPresent } from "@/lib/jdMatch";
import { makeCv, makeJd } from "../helpers/fixtures";

describe("termPresent", () => {
  it("matches whole terms only, so 'java' is not found inside 'javascript'", () => {
    expect(termPresent("Built apps in JavaScript", "java")).toBe(false);
    expect(termPresent("Built apps in Java", "java")).toBe(true);
  });

  it("does not treat 'c' as present in 'C++' and finds 'c#' as a whole term", () => {
    expect(termPresent("C++ and Rust", "c")).toBe(false);
    expect(termPresent("I write C# services", "c#")).toBe(true);
  });

  it("escapes regex characters in the term", () => {
    expect(termPresent("Node.js backend", "node.js")).toBe(true);
    expect(termPresent("Nodexjs backend", "node.js")).toBe(false);
  });

  it("is case-insensitive and ignores an empty term", () => {
    expect(termPresent("typescript", "TypeScript")).toBe(true);
    expect(termPresent("anything", "   ")).toBe(false);
  });
});

describe("jdRequirements", () => {
  it("keeps must-have, nice-to-have then keyword terms in order, without case-insensitive duplicates", () => {
    const jd = makeJd({
      mustHaveSkills: ["React", "react ", " A "],
      niceToHaveSkills: ["TypeScript", "react"],
      keywords: ["React Native", "x"],
    });
    expect(jdRequirements(jd)).toEqual(["React", "TypeScript", "React Native"]);
  });

  it("drops one-character terms", () => {
    expect(jdRequirements(makeJd({ mustHaveSkills: ["R"], niceToHaveSkills: [], keywords: [] }))).toEqual([]);
  });
});

describe("jdMatchScore", () => {
  it("scores the share of requirements found in the CV and lists the missing ones", () => {
    // Requirements: React, TypeScript (found), GraphQL, design systems (missing).
    const result = jdMatchScore(makeCv(), makeJd());
    expect(result.score).toBe(50);
    expect(result.matched).toEqual(["React", "TypeScript"]);
    expect(result.missing).toEqual(["GraphQL", "design systems"]);
  });

  it("is 100 when every requirement is in the CV", () => {
    const jd = makeJd({ niceToHaveSkills: [], keywords: [] });
    expect(jdMatchScore(makeCv(), jd)).toMatchObject({ score: 100, missing: [] });
  });

  it("is 0 (not NaN) when the JD has no requirements", () => {
    const jd = makeJd({ mustHaveSkills: [], niceToHaveSkills: [], keywords: [] });
    expect(jdMatchScore(makeCv(), jd)).toEqual({ score: 0, matched: [], missing: [] });
  });

  it("does not count a requirement that only appears in a word that merely contains it", () => {
    const cv = makeCv({ skills: [{ category: "Languages", items: ["JavaScript"] }] });
    const jd = makeJd({ mustHaveSkills: ["Java"], niceToHaveSkills: [], keywords: [] });
    expect(jdMatchScore(cv, jd).missing).toEqual(["Java"]);
  });
});

describe("pruneSkillsToJd", () => {
  it("removes skills unrelated to the JD and keeps the relevant ones in order", () => {
    const cv = makeCv({
      skills: [
        { category: "Languages", items: ["Cobol", "TypeScript", "Python", " ", "React"] },
        { category: "Tools", items: ["Figma"] },
      ],
    });
    const { cv: pruned, removed } = pruneSkillsToJd(cv, makeJd(), "We need React and TypeScript engineers.");
    expect(pruned.skills).toEqual([{ category: "Languages", items: ["TypeScript", "React"] }]);
    expect(removed).toEqual(["Cobol", "Python", "Figma"]);
  });

  it("keeps a skill that shares a term with a requirement", () => {
    const cv = makeCv({ skills: [{ category: "Frameworks", items: ["React Hooks", "Cobol"] }] });
    const { cv: pruned, removed } = pruneSkillsToJd(cv, makeJd(), "Frontend role.");
    expect(pruned.skills[0].items).toEqual(["React Hooks"]);
    expect(removed).toEqual(["Cobol"]);
  });

  it("keeps a skill that appears in the raw JD text even if it is not a requirement", () => {
    const cv = makeCv({ skills: [{ category: "Tools", items: ["Docker"] }] });
    const { cv: pruned } = pruneSkillsToJd(cv, makeJd(), "Nice to have: Docker.");
    expect(pruned.skills[0].items).toEqual(["Docker"]);
  });

  it("does not touch bullets, roles or the header", () => {
    const cv = makeCv();
    const { cv: pruned } = pruneSkillsToJd(cv, makeJd(), "");
    expect(pruned.experience).toEqual(cv.experience);
    expect(pruned.header).toEqual(cv.header);
  });
});

describe("termPresent normalisation (edited CVs must match the JD wording)", () => {
  it("treats plurals as the same term", () => {
    expect(termPresent("Designed REST APIs for payments", "REST API")).toBe(true);
    expect(termPresent("Wrote unit tests", "unit test")).toBe(true);
  });

  it("ignores punctuation and spacing differences", () => {
    expect(termPresent("Built services in Node.js", "NodeJS")).toBe(true);
    expect(termPresent("Built services in NodeJS", "Node.js")).toBe(true);
    expect(termPresent("Built services in Node js", "nodejs")).toBe(true);
    expect(termPresent("Owned CI-CD pipelines", "CI/CD")).toBe(true);
    expect(termPresent("Built a back end in Go", "backend")).toBe(true);
  });

  it("still does not match a different word that shares letters", () => {
    expect(termPresent("Built apps in JavaScript", "java")).toBe(false);
    expect(termPresent("Used PostgreSQL", "SQL")).toBe(false);
  });

  it("matches a requirement that was added to the skills list after an edit", () => {
    const before = makeCv();
    const after = makeCv({ skills: [{ category: "Languages", items: ["TypeScript", "React", "Node.js", "GraphQL"] }] });
    const jd = makeJd({ niceToHaveSkills: ["GraphQL"], keywords: [] });
    expect(jdMatchScore(before, jd).missing).toEqual(["GraphQL"]);
    expect(jdMatchScore(after, jd)).toMatchObject({ score: 100, missing: [] });
  });
});
