import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "@/auth";
import { POST as score } from "@/app/api/score/route";
import { aiCalls, installAiMock, resetAi } from "../helpers/anthropic";
import { clearTestDb, setupTestDb } from "../helpers/testDb";
import { makeCv, makeJd, makeProfile } from "../helpers/fixtures";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", async () => {
  const helper = await import("../helpers/testDb");
  return { db: () => helper.testDb() };
});

let ipCounter = 0;
const post = (body: unknown) =>
  new Request("http://localhost/api/score", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": `198.51.100.${++ipCounter}` },
    body: JSON.stringify(body),
  });

beforeAll(async () => {
  await setupTestDb();
  await installAiMock();
});

beforeEach(async () => {
  await clearTestDb();
  resetAi();
  vi.mocked(auth).mockResolvedValue({ user: { id: "scorer" } } as never);
});

describe("POST /api/score (rule-based, no AI call)", () => {
  it("returns 401 when not signed in", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);
    const res = await score(post({ cv: makeCv(), jd: makeJd() }));
    expect(res.status).toBe(401);
  });

  it("scores a tailored CV and returns the report, without calling the AI", async () => {
    const res = await score(post({ cv: makeCv(), jd: makeJd() }));
    expect(res.status).toBe(200);
    const { report } = await res.json();
    expect(report.jdMatch).toBe(50);
    expect(report.jdMissing).toEqual(["GraphQL", "design systems"]);
    expect(report.overall).toEqual(expect.any(Number));
    expect(aiCalls).toHaveLength(0);
  });

  it("scores the original profile when no CV is given, so 'before' and 'after' use the same rules", async () => {
    const res = await score(post({ profile: makeProfile(), jd: makeJd() }));
    const { report } = await res.json();
    expect(report.categories.map((c: { name: string }) => c.name)).toContain("Skills fit");
    expect(report.gaps.length).toBe(4);
  });

  it("prefers the CV over the profile when both are sent", async () => {
    const withCv = await (await score(post({ cv: makeCv(), profile: makeProfile(), jd: makeJd() }))).json();
    const cvOnly = await (await score(post({ cv: makeCv(), jd: makeJd() }))).json();
    expect(withCv.report.jdMatch).toBe(cvOnly.report.jdMatch);
    expect(withCv.report.overall).toBe(cvOnly.report.overall);
  });

  it("requires a CV or a profile", async () => {
    const res = await score(post({ jd: makeJd() }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Invalid request data.");
  });

  it("rejects a JD that is missing required fields, with details", async () => {
    const res = await score(post({ cv: makeCv(), jd: { jobTitle: "Only a title" } }));
    expect(res.status).toBe(400);
    expect((await res.json()).details.length).toBeGreaterThan(0);
  });
});
