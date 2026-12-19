// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { ScoreView, scoreColor } from "@/components/ScoreView";
import { makeReport } from "../helpers/fixtures";

afterEach(cleanup);

describe("scoreColor", () => {
  it("is green from 80, amber from 60, red below", () => {
    expect(scoreColor(80)).toBe("#16a34a");
    expect(scoreColor(60)).toBe("#d97706");
    expect(scoreColor(59)).toBe("#dc2626");
  });
});

describe("ScoreView", () => {
  it("shows the CV score and the JD match as separate scores with the verdict", () => {
    render(<ScoreView report={makeReport({ overall: 72, jdMatch: 50 })} />);

    expect(screen.getByText("CV score")).toBeTruthy();
    expect(screen.getByText("JD match")).toBeTruthy();
    expect(screen.getByText("72")).toBeTruthy();
    expect(screen.getByText("50")).toBeTruthy();
    expect(screen.getByText("CV score 72/100. JD match 50%. 9 of 14 checks pass.")).toBeTruthy();
  });

  it("shows before and after scores, and the change per category, when a 'before' report is given", () => {
    const before = makeReport({
      overall: 40,
      categories: [{ name: "ATS keywords", score: 20, note: "" }],
    });
    const after = makeReport({
      overall: 72,
      categories: [{ name: "ATS keywords", score: 60, note: "" }],
    });
    render(<ScoreView report={after} before={before} />);

    expect(screen.getByText("Before")).toBeTruthy();
    expect(screen.getByText("After")).toBeTruthy();
    expect(screen.getByText("20 → 60")).toBeTruthy();
  });

  it("lists each JD requirement with its status and a suggested fix", () => {
    render(<ScoreView report={makeReport()} />);

    const table = screen.getByRole("table");
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);

    const missing = within(rows[1]);
    expect(missing.getByText("GraphQL")).toBeTruthy();
    expect(missing.getByText("missing")).toBeTruthy();
    expect(missing.getByText(/Add only if you have this experience/)).toBeTruthy();
  });

  it("shows the note for each category", () => {
    render(<ScoreView report={makeReport()} />);
    expect(screen.getByText("Needs work: all must-have skills appear")).toBeTruthy();
  });
});
