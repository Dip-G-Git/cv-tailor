import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "@/auth";
import { POST as parseCv } from "@/app/api/parse-cv/route";
import { FREE_MODEL, PARSE_MODEL } from "@/lib/llm";
import { aiCalls, installAiMock, queueAi, resetAi, userText } from "../helpers/anthropic";
import { clearTestDb, setupTestDb, testDb } from "../helpers/testDb";
import { makeProfile } from "../helpers/fixtures";
import { userPlans } from "@/lib/db/schema";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", async () => {
  const helper = await import("../helpers/testDb");
  return { db: () => helper.testDb() };
});

let ipCounter = 0;
const LONG_CV = "Asha Rao\nSenior Frontend Engineer\n" + "Built payments dashboards in React and TypeScript. ".repeat(4);

const upload = (file: File | null, ip = `192.0.2.${++ipCounter}`) => {
  const form = new FormData();
  if (file) form.append("file", file);
  return new Request("http://localhost/api/parse-cv", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: form,
  });
};

const txt = (content: string, name = "cv.txt") => new File([content], name, { type: "text/plain" });

beforeAll(async () => {
  await setupTestDb();
  await installAiMock();
});

beforeEach(async () => {
  await clearTestDb();
  resetAi();
  vi.mocked(auth).mockResolvedValue({ user: { id: "parser" } } as never);
});

describe("POST /api/parse-cv", () => {
  it("returns 401 when not signed in", async () => {
    vi.mocked(auth).mockResolvedValueOnce(null as never);
    expect((await parseCv(upload(txt(LONG_CV)))).status).toBe(401);
  });

  it("asks for a file when none is sent", async () => {
    const res = await parseCv(upload(null));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "No file uploaded." });
  });

  it("refuses files over 5 MB before reading them", async () => {
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "cv.txt", { type: "text/plain" });
    const res = await parseCv(upload(big));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "File is larger than 5 MB." });
    expect(aiCalls).toHaveLength(0);
  });

  it("explains when too little text can be read (for example a scanned image)", async () => {
    const res = await parseCv(upload(txt("tiny")));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("scanned image");
    expect(aiCalls).toHaveLength(0);
  });

  it("rejects an unsupported file type", async () => {
    const res = await parseCv(upload(new File(["binary"], "cv.exe", { type: "application/octet-stream" })));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toContain("Unsupported file type");
  });

  it("parses a free user's CV on the free model and returns the profile", async () => {
    queueAi({ parsed: makeProfile() });
    const res = await parseCv(upload(txt(LONG_CV)));

    expect(res.status).toBe(200);
    expect((await res.json()).profile.personal.name).toBe("Asha Rao");
    expect(aiCalls[0].params.model).toBe(FREE_MODEL);
    expect(userText(aiCalls[0])).toContain("<cv_text>");
    expect(userText(aiCalls[0])).toContain("Built payments dashboards");
  });

  it("parses a paid user's CV on the parse model", async () => {
    await testDb().insert(userPlans).values({ userId: "parser", plan: "paid" });
    queueAi({ parsed: makeProfile() });
    await parseCv(upload(txt(LONG_CV)));
    expect(aiCalls[0].params.model).toBe(PARSE_MODEL);
  });
});
