// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { JdStep } from "@/components/JdStep";
import type { CandidateProfile, JDProfile } from "@/lib/schemas";

afterEach(cleanup);

const jd = { jobTitle: "Engineer", mustHaveSkills: [], niceToHaveSkills: [], keywords: [] } as unknown as JDProfile;
const profile = {} as CandidateProfile;

function renderStep(onGenerate: () => void) {
  return render(
    <JdStep
      jdRaw={"x".repeat(60)}
      jd={jd}
      onChange={() => {}}
      onBack={() => {}}
      onGenerate={onGenerate}
      generating={false}
      profile={profile}
      scoreBefore={null}
      onScoreBefore={() => {}}
    />,
  );
}

describe("JdStep generate button", () => {
  it("calls onGenerate with no arguments, so the click event never reaches the request body", () => {
    const onGenerate = vi.fn();
    renderStep(onGenerate);
    fireEvent.click(screen.getByRole("button", { name: /Transform to JD-matched CV/ }));
    expect(onGenerate).toHaveBeenCalledTimes(1);
    expect(onGenerate.mock.calls[0]).toEqual([]);
  });
});
