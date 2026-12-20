import { describe, expect, it } from "vitest";
import { runChecks } from "@/lib/cvChecks";
import { buildFixupMessage, failingChecks, fixableFailures, fixupProblems, UNFIXABLE_CHECKS } from "@/lib/cvFixup";
import { keywordBlock } from "@/lib/prompts/generateCv";
import { makeCv, makeJd, makeProfile } from "../helpers/fixtures";

describe("fix-up problems", () => {
  it("never asks the model to fix an item that only the candidate's data can change", () => {
    const cv = makeCv({ header: { ...makeProfile().personal, linkedin: "" } });
    const checks = runChecks(cv, makeJd());
    const fixable = fixableFailures(checks).map((c) => c.label);

    expect(checks.find((c) => c.label === "Complete contact details")?.pass).toBe(false);
    expect(fixable).not.toContain("Complete contact details");
    for (const label of UNFIXABLE_CHECKS) expect(fixable).not.toContain(label);
  });

  it("lists every JD keyword still missing, not just the first few", () => {
    const cv = makeCv();
    const problems = fixupProblems(cv, makeJd(), runChecks(cv, makeJd()), []);
    expect(problems.join("\n")).toContain("still missing from the CV: GraphQL, design systems");
  });

  it("does not ask for a must-have skill the CV already mentions", () => {
    const jd = makeJd({ mustHaveSkills: ["React"], niceToHaveSkills: [], keywords: [], responsibilities: [] });
    const cv = makeCv({
      summary:
        "Frontend engineer with React and TypeScript experience building accessible banking interfaces for product teams across fintech and retail. Works closely with designers to ship clear, reliable screens that customers use every day. Focuses on simple code, strong testing and steady delivery.",
    });
    const checks = runChecks(cv, jd);
    const fixable = fixableFailures(checks);
    expect(fixable.map((c) => c.label)).not.toContain("Covers 80%+ of must-have skills");
  });
});

describe("fix-up message", () => {
  it("adds the previous CV and each problem, and keeps the fidelity rules", () => {
    const cv = makeCv();
    const msg = buildFixupMessage("BASE CONTEXT", cv, ["Checklist item \"Length\" fails (120 words).", "Add GraphQL."]);
    expect(msg.startsWith("BASE CONTEXT")).toBe(true);
    expect(msg).toContain("<previous_attempt>");
    expect(msg).toContain("- Add GraphQL.");
    expect(msg).toContain("Keep company names, client names, titles and dates exactly as they are.");
  });

  it("reports failing checks as readable lines", () => {
    const cv = makeCv();
    const lines = failingChecks(runChecks(cv, makeJd()));
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.every((l) => l.includes(": "))).toBe(true);
  });
});

describe("keyword block", () => {
  it("is empty without requirements and lists each one otherwise", () => {
    expect(keywordBlock([])).toBe("");
    const block = keywordBlock(["React", "design systems"]);
    expect(block).toContain("<jd_keywords>");
    expect(block).toContain("- React\n- design systems");
  });
});
