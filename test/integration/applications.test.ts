import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { auth } from "@/auth";
import { GET } from "@/app/api/applications/route";
import * as one from "@/app/api/applications/[id]/route";
import { clearTestDb, closeTestDb, setupTestDb } from "../helpers/testDb";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", async () => {
  const helper = await import("../helpers/testDb");
  return { db: () => helper.testDb() };
});

const ID = "3f6c1a7e-2b4d-4e8f-9a1b-0c2d3e4f5a6b";
const OTHER_ID = "7d9e0f1a-2b3c-4d5e-8f9a-1b2c3d4e5f60";

const signIn = (id: string | null) =>
  vi.mocked(auth).mockResolvedValue((id ? { user: { id } } : null) as never);

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

const upsert = (id: string, body: Record<string, unknown>) =>
  one.PUT(
    new Request(`http://localhost/api/applications/${id}`, { method: "PUT", body: JSON.stringify(body) }),
    ctx(id),
  );

const baseBody = (overrides: Record<string, unknown> = {}) => ({
  label: "Acme – Frontend Engineer",
  url: "https://jobs.example.com/123",
  createdAt: Date.parse("2026-12-01T10:00:00Z"),
  updatedAt: Date.parse("2026-12-02T10:00:00Z"),
  session: { step: 2, jdRaw: "We need React", history: [] },
  ...overrides,
});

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

describe("applications API (real Postgres)", () => {
  it("refuses requests without a signed-in user", async () => {
    signIn(null);
    const res = await GET();
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Not signed in." });
  });

  it("saves an application and lists it back in the client's shape", async () => {
    expect((await upsert(ID, baseBody())).status).toBe(200);

    const listed = await (await GET()).json();
    expect(listed.apps).toHaveLength(1);
    expect(listed.apps[0]).toEqual({
      id: ID,
      label: "Acme – Frontend Engineer",
      company: "",
      url: "https://jobs.example.com/123",
      createdAt: Date.parse("2026-12-01T10:00:00Z"),
      updatedAt: Date.parse("2026-12-02T10:00:00Z"),
      session: { step: 2, jdRaw: "We need React", history: [] },
    });
  });

  it("saves the company name with the application", async () => {
    await upsert(ID, baseBody({ company: "Acme Ltd" }));
    const [app] = (await (await GET()).json()).apps;
    expect(app.company).toBe("Acme Ltd");
  });

  it("updates an existing application and keeps its original creation time", async () => {
    await upsert(ID, baseBody());
    await upsert(ID, baseBody({ label: "Renamed", createdAt: Date.parse("2026-12-10T00:00:00Z") }));

    const [app] = (await (await GET()).json()).apps;
    expect(app.label).toBe("Renamed");
    expect(app.createdAt).toBe(Date.parse("2026-12-01T10:00:00Z"));
  });

  it("orders the list by most recently updated", async () => {
    await upsert(ID, baseBody({ label: "older", updatedAt: Date.parse("2026-12-02T00:00:00Z") }));
    await upsert(OTHER_ID, baseBody({ label: "newer", updatedAt: Date.parse("2026-12-05T00:00:00Z") }));
    const labels = (await (await GET()).json()).apps.map((a: { label: string }) => a.label);
    expect(labels).toEqual(["newer", "older"]);
  });

  it("does not let one user overwrite another user's application", async () => {
    await upsert(ID, baseBody({ label: "A's work" }));

    signIn("user-b");
    const res = await upsert(ID, baseBody({ label: "B tries to overwrite" }));
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found." });

    signIn("user-a");
    const [mine] = (await (await GET()).json()).apps;
    expect(mine.label).toBe("A's work");
  });

  it("shows each user only their own applications", async () => {
    await upsert(ID, baseBody());
    signIn("user-b");
    expect((await (await GET()).json()).apps).toEqual([]);
  });

  it("deletes only the signed-in user's application", async () => {
    await upsert(ID, baseBody());
    signIn("user-b");
    await one.DELETE(new Request("http://x", { method: "DELETE" }), ctx(ID));

    signIn("user-a");
    expect((await (await GET()).json()).apps).toHaveLength(1);

    await one.DELETE(new Request("http://x", { method: "DELETE" }), ctx(ID));
    expect((await (await GET()).json()).apps).toEqual([]);
  });

  it("rejects a malformed id before touching the database", async () => {
    const res = await upsert("not-a-uuid", baseBody());
    expect(res.status).toBe(400);
  });

  it("rejects a body larger than 2 MB", async () => {
    const huge = baseBody({ session: { blob: "x".repeat(2_000_001) } });
    const res = await upsert(ID, huge);
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "Application is too large to save." });
  });

  it("rejects an unsigned upsert", async () => {
    signIn(null);
    const res = await upsert(ID, baseBody());
    expect(res.status).toBe(401);
  });
});
