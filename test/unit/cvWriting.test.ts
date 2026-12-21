import { describe, expect, it } from "vitest";
import { GENERATE_CV_SYSTEM } from "@/lib/prompts/generateCv";
import { DEFAULT_LAYOUT } from "@/lib/layout";

describe("CV writing rules and defaults", () => {
  it("asks for plain English and forbids invented metrics", () => {
    expect(GENERATE_CV_SYSTEM).toContain("plain, easy English");
    expect(GENERATE_CV_SYSTEM).toContain("Never invent a figure");
    expect(GENERATE_CV_SYSTEM).toContain("at most 2 such bullets per role");
  });

  it("frames bullets around what they gave the business, project and team", () => {
    expect(GENERATE_CV_SYSTEM).toContain("what it gave the business, the project or the team");
  });

  it("defaults the CV to roomier line spacing and narrow margins for more text width", () => {
    expect(DEFAULT_LAYOUT.lineHeight).toBe(1.5);
    expect(DEFAULT_LAYOUT.margins).toBe("narrow");
  });
});
