import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { POST as generate } from "@/app/api/generate/route";
import { POST as score } from "@/app/api/score/route";
import { userMonthlyUsage, userPlans } from "@/lib/db/schema";
import { FREE_MODEL, WRITE_MODEL } from "@/lib/llm";
import { aiCalls, installAiMock, queueAi, resetAi, userText } from "../helpers/anthropic";
import { clearTestDb, closeTestDb, setupTestDb, testDb } from "../helpers/testDb";
import { JD_RAW, makeCv, makeJd, makeProfile } from "../helpers/fixtures";
import { LlmError } from "@/lib/llm";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", async () => {
  const helper = await import("../helpers/testDb");
  return { db: () => helper.testDb() };
});

let ipCounter = 0;
/** Each test gets its own IP so the in-memory rate limiter never interferes. */
const nextIp = () => `203.0.113.${++ipCounter}`;

const post = (body: unknown, ip = nextIp()) =>
  new Request("http://localhost/api/generate", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });

const payload = (overrides: Record<string, unknown> = {}) => ({
  profile: makeProfile(),
  jd: makeJd(),
  jdRaw: JD_RAW,
  ...overrides,
});

const signIn = (id: string | null) => vi.mocked(auth).mockResolvedValue((id ? { user: { id } } : null) as never);

const usageRows = (userId: string) =>
  testDb().select().from(userMonthlyUsage).where(eq(userMonthlyUsage.userId, userId));

beforeAll(async () => {
  await setupTestDb();
  await installAiMock();
});

beforeEach(async () => {
  await clearTestDb();
  resetAi();
  signIn("free-user");
});

afterAll(async () => {
  await closeTestDb();
});

describe("POST /api/generate", () => {
  it("returns 401 and calls nothing when no one is signed in", async () => {
    signIn(null);
    const res = await generate(post(payload()));
    expect(res.status).toBe(401);
    expect(aiCalls).toHaveLength(0);
  });

  it("asks for at least one work experience entry before using the AI", async () => {
    const res = await generate(post(payload({ profile: makeProfile({ experience: [] }) })));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Add at least one work experience entry." });
    expect(aiCalls).toHaveLength(0);
    expect(await usageRows("free-user")).toHaveLength(0);
  });

  it("gives a free user's first CV of the month the write model and the next ones the free model", async () => {
    // Each request is a draft plus one fix-up pass (the fixture does not pass every checklist item).
    queueAi({ parsed: makeCv() }, { parsed: makeCv() }, { parsed: makeCv() }, { parsed: makeCv() });

    expect((await generate(post(payload()))).status).toBe(200);
    expect((await generate(post(payload()))).status).toBe(200);

    expect(aiCalls.map((c) => c.params.model)).toEqual([WRITE_MODEL, WRITE_MODEL, FREE_MODEL, FREE_MODEL]);
  });

  it("always uses the write model for a paid user", async () => {
    await testDb().insert(userPlans).values({ userId: "paid-user", plan: "paid" });
    signIn("paid-user");
    queueAi({ parsed: makeCv() }, { parsed: makeCv() }, { parsed: makeCv() }, { parsed: makeCv() });

    await generate(post(payload()));
    await generate(post(payload()));

    expect(aiCalls.map((c) => c.params.model)).toEqual([WRITE_MODEL, WRITE_MODEL, WRITE_MODEL, WRITE_MODEL]);
    expect(await testDb().select().from(userMonthlyUsage)).toHaveLength(0);
  });

  it("returns the CV with the company, title and dates from the profile, even if the model changed them", async () => {
    const drifted = makeCv();
    drifted.experience[0] = { ...drifted.experience[0], company: "Acme Bank Pvt Ltd", endDate: "2025", jobTitle: "Lead" };
    drifted.header = { ...drifted.header, name: "Model Made This Up" };
    queueAi({ parsed: drifted }, { parsed: drifted });

    const res = await generate(post(payload()));
    const { cv, warnings } = await res.json();

    expect(warnings.filter((w: string) => /company|title|date/i.test(w))).toEqual([]);
    expect(cv.experience[0]).toMatchObject({
      company: "Acme Bank",
      client: "HSBC",
      jobTitle: "Senior Engineer",
      startDate: "Jan 2022",
      endDate: "Present",
    });
    expect(cv.header.name).toBe("Asha Rao");
  });

  it("retries once with the rule violations spelled out, then returns the corrected CV", async () => {
    const broken = makeCv();
    broken.experience[1].bullets.push({ ...broken.experience[1].bullets[0], text: "Led a team of 4 engineers" });
    broken.experience[1].bullets.forEach((b) => (b.isQuantified = true)); // 3 quantified bullets in one role
    queueAi({ parsed: broken }, { parsed: makeCv() }, { parsed: makeCv() });

    const res = await generate(post(payload()));
    const { warnings } = await res.json();

    expect(aiCalls).toHaveLength(3);
    expect(userText(aiCalls[1])).toContain("<previous_attempt>");
    expect(userText(aiCalls[1])).toContain("The limit is 2 per role.");
    expect(warnings.filter((w: string) => w.includes("isQuantified"))).toEqual([]);
  });

  it("returns the remaining warnings when the retry still breaks a rule", async () => {
    const broken = makeCv();
    broken.experience[1].bullets.push({ ...broken.experience[1].bullets[0], text: "Led a team of 4 engineers" });
    broken.experience[1].bullets.forEach((b) => (b.isQuantified = true));
    queueAi({ parsed: broken }, { parsed: broken });

    const { warnings } = await (await generate(post(payload()))).json();
    expect(warnings.some((w: string) => w.includes("The limit is 2 per role."))).toBe(true);
  });

  it("removes skills that have nothing to do with the JD", async () => {
    const cv = makeCv({ skills: [{ category: "Languages", items: ["Cobol", "TypeScript", "Figma"] }] });
    queueAi({ parsed: cv });

    const { cv: out } = await (await generate(post(payload()))).json();
    expect(out.skills).toEqual([{ category: "Languages", items: ["TypeScript"] }]);
  });

  it("sends the profile, JD and any base CV layout to the model, but not the layout of the base CV", async () => {
    queueAi({ parsed: makeCv() });
    const baseCv = { ...makeCv(), layout: { fontFamily: "serif" } };
    await generate(post(payload({ baseCv })));

    const text = userText(aiCalls[0]);
    expect(text).toContain("Asha Rao");
    expect(text).toContain("Frontend Engineer");
    expect(text).not.toContain('"fontFamily"');
  });

  it("gives back the free month's premium CV when the generation fails, so the retry gets Sonnet again", async () => {
    queueAi(
      { error: new LlmError("The AI declined this request. Try rephrasing your input.", 422) },
      { parsed: makeCv() },
      { parsed: makeCv() },
    );

    const failed = await generate(post(payload()));
    expect(failed.status).toBe(422);
    expect((await usageRows("free-user"))[0].premiumUsed).toBe(false);

    const retry = await generate(post(payload()));
    expect(retry.status).toBe(200);
    expect(aiCalls.map((c) => c.params.model)).toEqual([WRITE_MODEL, WRITE_MODEL, WRITE_MODEL]);
  });

  it("does not use up the free month's premium CV when the request is rate-limited", async () => {
    // Use up the 10-per-minute allowance for one IP with cheap rule-based score calls.
    const ip = nextIp();
    for (let i = 0; i < 10; i++) {
      await score(
        new Request("http://localhost/api/score", {
          method: "POST",
          headers: { "content-type": "application/json", "x-forwarded-for": ip },
          body: JSON.stringify({ profile: makeProfile(), jd: makeJd() }),
        }),
      );
    }

    const res = await generate(post(payload(), ip));
    expect(res.status).toBe(429);
    expect(aiCalls).toHaveLength(0);
    expect(await usageRows("free-user")).toHaveLength(0);
  });

  it("runs a fix-up pass for missing JD keywords and keeps the fixed CV when it has fewer problems", async () => {
    const draft = makeCv();
    const fixed = makeCv({
      skills: [{ category: "Languages", items: ["TypeScript", "React", "GraphQL", "design systems"] }],
    });
    queueAi({ parsed: draft }, { parsed: fixed });

    const { cv, warnings } = await (await generate(post(payload()))).json();

    expect(aiCalls.length).toBeGreaterThanOrEqual(2);
    expect(userText(aiCalls[1])).toContain("<previous_attempt>");
    expect(userText(aiCalls[1])).toContain("GraphQL");
    expect(userText(aiCalls[1])).toContain("design systems");
    expect(cv.skills[0].items).toContain("GraphQL");
    expect(warnings.some((w: string) => w.startsWith("JD keywords present"))).toBe(false);
  });

  it("sends the JD keywords in the first draft request", async () => {
    queueAi({ parsed: makeCv() }, { parsed: makeCv() });
    await generate(post(payload()));

    const text = userText(aiCalls[0]);
    expect(text).toContain("<jd_keywords>");
    expect(text).toContain("- design systems");
    expect(text).toContain("CHECKLIST");
  });

  it("keeps the draft when the fix-up pass fails", async () => {
    const draft = makeCv({ skills: [{ category: "Languages", items: ["TypeScript", "React"] }] });
    queueAi({ parsed: draft }, { error: new LlmError("The AI service is rate-limited.", 429) });

    const res = await generate(post(payload()));
    expect(res.status).toBe(200);
    const { cv, warnings } = await res.json();
    expect(cv.skills[0].items).toEqual(["TypeScript", "React"]);
    expect(warnings.some((w: string) => w.startsWith("JD keywords present"))).toBe(true);
  });

  it("does not ask for a fix-up when a pass made no progress", async () => {
    queueAi({ parsed: makeCv() }, { parsed: makeCv() });
    await generate(post(payload()));
    expect(aiCalls).toHaveLength(2);
  });

  it("reports a bad request body with details", async () => {
    const res = await generate(post({ profile: makeProfile(), jd: makeJd() }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Invalid request data.");
  });
});
