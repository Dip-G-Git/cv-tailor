import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "@/auth";
import { GET, PUT } from "@/app/api/profile/route";
import { clearTestDb, closeTestDb, setupTestDb } from "../helpers/testDb";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", async () => {
  const helper = await import("../helpers/testDb");
  return { db: () => helper.testDb() };
});

const signIn = (id: string | null) => vi.mocked(auth).mockResolvedValue((id ? { user: { id } } : null) as never);

const details = { displayName: "Asha Rao", phone: "+91 98000 00000", location: "Kolkata", linkedin: "https://linkedin.com/in/asha" };

const put = (body: unknown) => PUT(new Request("http://localhost/api/profile", { method: "PUT", body: JSON.stringify(body) }));

beforeAll(async () => {
  await setupTestDb();
});

beforeEach(async () => {
  await clearTestDb();
  signIn("user-a");
});

afterAll(async () => {
  await closeTestDb();
});

describe("profile API (real Postgres)", () => {
  it("refuses requests without a signed-in user", async () => {
    signIn(null);
    expect((await GET()).status).toBe(401);
    expect((await put(details)).status).toBe(401);
  });

  it("returns null until details are saved", async () => {
    expect(await (await GET()).json()).toEqual({ details: null });
  });

  it("saves the details and returns them for the same user", async () => {
    expect((await put(details)).status).toBe(200);
    expect(await (await GET()).json()).toEqual({ details });
  });

  it("overwrites the saved details on a second save", async () => {
    await put(details);
    await put({ ...details, location: "Bengaluru" });
    expect((await (await GET()).json()).details.location).toBe("Bengaluru");
  });

  it("keeps each user's details separate", async () => {
    await put(details);
    signIn("user-b");
    expect(await (await GET()).json()).toEqual({ details: null });
  });

  it("rejects details with unexpected fields or values that are too long", async () => {
    expect((await put({ ...details, phone: "x".repeat(100) })).status).toBeGreaterThanOrEqual(400);
    expect((await put({ displayName: "Only a name" })).status).toBeGreaterThanOrEqual(400);
  });
});
