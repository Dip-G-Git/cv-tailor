import { describe, expect, it } from "vitest";
import { cvVersion, duplicateCvById, initialSession, listCvs, removeCvById, renameCvById } from "@/lib/applications";
import { makeCv } from "../helpers/fixtures";

const cv = (name: string) => ({ ...initialSession(), cvName: name, history: [makeCv()], historyIndex: 0 });

describe("CV list helpers", () => {
  it("duplicates a CV as a new parked CV without changing the active one", () => {
    const s = cv("Backend");
    const dup = duplicateCvById(s, "main", "Backend copy");
    const names = listCvs(dup).map((c) => c.name);
    expect(names).toEqual(["Backend", "Backend copy"]);
    expect(listCvs(dup)[0].active).toBe(true);
    const copyId = listCvs(dup)[1].id;
    expect(cvVersion(dup, copyId)).toEqual(makeCv());
  });

  it("renames the active CV and a parked CV", () => {
    const withCopy = duplicateCvById(cv("Backend"), "main", "Copy");
    const copyId = listCvs(withCopy)[1].id;
    const renamed = renameCvById(withCopy, copyId, "Frontend");
    expect(listCvs(renamed).map((c) => c.name)).toEqual(["Backend", "Frontend"]);
    expect(listCvs(renameCvById(renamed, "main", "Platform")).map((c) => c.name)).toEqual(["Platform", "Frontend"]);
  });

  it("removes a parked CV, and the active CV hands over to another CV", () => {
    const withCopy = duplicateCvById(cv("Backend"), "main", "Copy");
    const copyId = listCvs(withCopy)[1].id;
    expect(listCvs(removeCvById(withCopy, copyId)).map((c) => c.name)).toEqual(["Backend"]);
    const afterActive = removeCvById(withCopy, "main");
    expect(listCvs(afterActive).map((c) => c.name)).toEqual(["Copy"]);
    expect(listCvs(afterActive)[0].active).toBe(true);
  });

  it("returns null for a CV id that does not exist", () => {
    expect(cvVersion(cv("Backend"), "missing")).toBeNull();
  });
});
