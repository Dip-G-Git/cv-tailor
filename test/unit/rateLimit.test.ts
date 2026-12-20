import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

type RateLimitModule = typeof import("@/lib/rateLimit");
let rateLimit: RateLimitModule["rateLimit"];

const req = (ip: string) => new Request("http://localhost/api/x", { headers: { "x-forwarded-for": ip } });

beforeAll(async () => {
  vi.stubEnv("RATE_LIMIT_PER_MINUTE", "3");
  vi.resetModules();
  ({ rateLimit } = await import("@/lib/rateLimit"));
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-19T10:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("rateLimit", () => {
  it("allows up to the limit per IP, then answers 429 with a message", async () => {
    expect(rateLimit(req("10.0.0.1"))).toBeNull();
    expect(rateLimit(req("10.0.0.1"))).toBeNull();
    expect(rateLimit(req("10.0.0.1"))).toBeNull();
    const blocked = rateLimit(req("10.0.0.1"));
    expect(blocked?.status).toBe(429);
    expect(await blocked?.json()).toEqual({ error: "Too many requests. Please wait a minute and try again." });
  });

  it("counts each IP separately", () => {
    for (let i = 0; i < 3; i++) rateLimit(req("10.0.0.2"));
    expect(rateLimit(req("10.0.0.3"))).toBeNull();
  });

  it("uses the first address in x-forwarded-for", () => {
    for (let i = 0; i < 3; i++) rateLimit(new Request("http://x", { headers: { "x-forwarded-for": "10.0.0.4, 172.16.0.1" } }));
    expect(rateLimit(new Request("http://x", { headers: { "x-forwarded-for": "10.0.0.4, 9.9.9.9" } }))?.status).toBe(429);
  });

  it("falls back to x-real-ip, then to a shared 'local' bucket", () => {
    for (let i = 0; i < 3; i++) rateLimit(new Request("http://x", { headers: { "x-real-ip": "10.0.0.5" } }));
    expect(rateLimit(new Request("http://x", { headers: { "x-real-ip": "10.0.0.5" } }))?.status).toBe(429);

    for (let i = 0; i < 3; i++) rateLimit(new Request("http://x"));
    expect(rateLimit(new Request("http://x"))?.status).toBe(429);
  });

  it("starts a new window after a minute", () => {
    for (let i = 0; i < 3; i++) rateLimit(req("10.0.0.6"));
    expect(rateLimit(req("10.0.0.6"))?.status).toBe(429);
    vi.setSystemTime(new Date("2026-12-19T10:01:01Z"));
    expect(rateLimit(req("10.0.0.6"))).toBeNull();
  });
});
