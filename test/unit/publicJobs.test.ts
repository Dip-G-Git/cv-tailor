import { describe, expect, it } from "vitest";
import { groupJobs, jobKey } from "@/lib/publicJobs";

describe("jobKey", () => {
  it("treats the same URL with a different case, fragment or trailing slash as one job", () => {
    expect(jobKey("url", "https://Jobs.example.com/1/")).toBe(jobKey("url", "jobs.example.com/1#apply"));
  });

  it("ignores spacing and case in a job description", () => {
    expect(jobKey("jd", "Senior  Engineer\n\nPython")).toBe(jobKey("jd", "senior engineer python"));
  });
});

describe("groupJobs", () => {
  it("gives one row per job and puts every CV for that job under it", () => {
    const rows = groupJobs([
      { source: "url", value: "https://jobs.example.com/1", cvs: [{ id: "a", name: "CV 1" }] },
      { source: "url", value: "https://JOBS.example.com/1/", cvs: [{ id: "b", name: "CV 2" }] },
      { source: "jd", value: "Backend role", cvs: [{ id: "c", name: "CV 3" }] },
    ]);
    expect(rows).toHaveLength(2);
    expect(rows[0].cvs.map((c) => c.id)).toEqual(["a", "b"]);
    expect(rows[1].source).toBe("jd");
  });

  it("does not repeat a CV that is listed twice", () => {
    const rows = groupJobs([
      { source: "jd", value: "Role", cvs: [{ id: "a", name: "CV 1" }] },
      { source: "jd", value: "Role", cvs: [{ id: "a", name: "CV 1" }] },
    ]);
    expect(rows[0].cvs).toHaveLength(1);
  });
});

import { newRecord } from "@/lib/applications";
import { publicJobsFromApps } from "@/lib/publicJobs";

describe("publicJobsFromApps", () => {
  it("makes one job per record, from its URL or else its job description", () => {
    const withUrl = { ...newRecord(), url: "https://jobs.example.com/1" };
    const withJd = { ...newRecord(), session: { ...newRecord().session, jdRaw: "Backend role" } };
    const empty = newRecord();
    const jobs = publicJobsFromApps([withUrl, withJd, empty]);
    expect(jobs.map((j) => [j.source, j.value])).toEqual([
      ["url", "https://jobs.example.com/1"],
      ["jd", "Backend role"],
    ]);
  });
});
