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
