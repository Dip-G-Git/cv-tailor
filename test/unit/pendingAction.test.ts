// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { savePendingAction, takePendingAction } from "@/lib/pendingAction";

afterEach(() => sessionStorage.clear());

describe("pending row action", () => {
  it("is saved, then taken exactly once", () => {
    savePendingAction({ action: "create", url: "https://jobs.example.com/1" });
    expect(takePendingAction()).toEqual({ action: "create", url: "https://jobs.example.com/1", jd: "" });
    expect(takePendingAction()).toBeNull();
  });

  it("keeps a pasted job description", () => {
    savePendingAction({ action: "matched", url: "", jd: "Senior engineer, Python" });
    expect(takePendingAction()).toEqual({ action: "matched", url: "", jd: "Senior engineer, Python" });
  });

  it("ignores a malformed stored value", () => {
    sessionStorage.setItem("cvtailor.pendingAction", JSON.stringify({ action: "delete-everything", url: "x" }));
    expect(takePendingAction()).toBeNull();
    sessionStorage.setItem("cvtailor.pendingAction", "not json");
    expect(takePendingAction()).toBeNull();
  });
});
