import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { userMonthlyUsage, userPlans } from "@/lib/db/schema";
import { claimPremiumCv, modelsFor, planFor, releasePremiumCv } from "@/lib/plans";
import { FREE_MODEL, PARSE_MODEL, WRITE_MODEL } from "@/lib/llm";
import { clearTestDb, closeTestDb, setupTestDb, testDb } from "../helpers/testDb";
import { installAiMock, resetAi } from "../helpers/anthropic";

vi.mock("@/lib/db", async () => {
  const helper = await import("../helpers/testDb");
  return { db: () => helper.testDb() };
});

beforeAll(async () => {
  await setupTestDb();
  await installAiMock();
});

beforeEach(async () => {
  await clearTestDb();
  resetAi();
  vi.useRealTimers();
});

afterAll(async () => {
  await closeTestDb();
});

const usage = (userId: string) => testDb().select().from(userMonthlyUsage).where(eq(userMonthlyUsage.userId, userId));

describe("planFor", () => {
  it("treats a user without a row as free", async () => {
    expect(await planFor("new-user")).toBe("free");
  });

  it("reads a paid plan that was set by hand", async () => {
    await testDb().insert(userPlans).values({ userId: "paid-user", plan: "paid" });
    expect(await planFor("paid-user")).toBe("paid");
  });

  it("treats any plan other than 'paid' as free", async () => {
    await testDb().insert(userPlans).values({ userId: "odd-user", plan: "trial" });
    expect(await planFor("odd-user")).toBe("free");
  });
});

describe("premium CV claim (free tier, one per calendar month)", () => {
  it("lets a free user claim the month's premium CV once", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T09:00:00Z"));
    expect(await claimPremiumCv("u1")).toBe("2026-12");
    expect(await claimPremiumCv("u1")).toBeNull();
    expect((await usage("u1"))[0]).toMatchObject({ month: "2026-12", premiumUsed: true });
  });

  it("gives the premium CV back when released, so it can be claimed again", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T09:00:00Z"));
    const month = (await claimPremiumCv("u2"))!;
    await releasePremiumCv("u2", month);
    expect((await usage("u2"))[0].premiumUsed).toBe(false);
    expect(await claimPremiumCv("u2")).toBe("2026-12");
  });

  it("resets with the calendar month, in UTC", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-31T23:30:00Z"));
    expect(await claimPremiumCv("u3")).toBe("2026-12");
    vi.setSystemTime(new Date("2027-01-01T00:30:00Z"));
    expect(await claimPremiumCv("u3")).toBe("2027-01");
    expect(await usage("u3")).toHaveLength(2);
  });

  it("keeps users apart", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T09:00:00Z"));
    expect(await claimPremiumCv("a")).toBe("2026-12");
    expect(await claimPremiumCv("b")).toBe("2026-12");
  });

  it("lets only one of two simultaneous claims win", async () => {
    const [first, second] = await Promise.all([claimPremiumCv("race"), claimPremiumCv("race")]);
    expect([first, second].filter((m) => m !== null)).toHaveLength(1);
  });
});

describe("modelsFor", () => {
  it("gives a paid user the split models and never touches the premium claim", async () => {
    await testDb().insert(userPlans).values({ userId: "paid", plan: "paid" });
    expect(await modelsFor("paid", { cvGeneration: true })).toEqual({ parse: PARSE_MODEL, write: WRITE_MODEL, premiumMonth: null });
    expect(await usage("paid")).toHaveLength(0);
  });

  it("gives a free user's first CV each month the write model, then the free model", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-15T09:00:00Z"));
    const first = await modelsFor("free-1", { cvGeneration: true });
    expect(first).toEqual({ parse: FREE_MODEL, write: WRITE_MODEL, premiumMonth: "2026-12" });

    const second = await modelsFor("free-1", { cvGeneration: true });
    expect(second).toEqual({ parse: FREE_MODEL, write: FREE_MODEL, premiumMonth: null });
  });

  it("does not spend the premium CV on parsing or refining (no cvGeneration flag)", async () => {
    const models = await modelsFor("free-2");
    expect(models.write).toBe(FREE_MODEL);
    expect(models.premiumMonth).toBeNull();
    expect(await usage("free-2")).toHaveLength(0);
  });

  it("gives back the premium model after a failed generation is refunded", async () => {
    const first = await modelsFor("free-3", { cvGeneration: true });
    expect(first.write).toBe(WRITE_MODEL);
    await releasePremiumCv("free-3", first.premiumMonth!);

    const retry = await modelsFor("free-3", { cvGeneration: true });
    expect(retry.write).toBe(WRITE_MODEL);
  });
});
