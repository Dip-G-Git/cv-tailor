import { describe, expect, it } from "vitest";
import { ANON_CV_PER_BROWSER_PER_DAY, claimAnonymousCv } from "@/lib/anonymousLimits";

const req = (ip: string) => new Request("http://localhost/api/generate", { headers: { "x-forwarded-for": ip } });

describe("anonymous CV limits", () => {
  it("allows a browser the daily number of CVs, then refuses with a 429 that offers login", async () => {
    const now = 1_000_000;
    for (let i = 0; i < ANON_CV_PER_BROWSER_PER_DAY; i++) {
      expect(claimAnonymousCv(req("10.0.0.1"), `browser-${now}-a`, now)).toBeNull();
    }
    const refused = claimAnonymousCv(req("10.0.0.1"), `browser-${now}-a`, now);
    expect(refused?.status).toBe(429);
    expect((await refused!.json()).limit).toBe(true);
  });

  it("counts each browser separately, and resets the next day", () => {
    const now = 2_000_000;
    for (let i = 0; i < ANON_CV_PER_BROWSER_PER_DAY; i++) claimAnonymousCv(req("10.0.0.2"), `browser-${now}-b`, now);
    expect(claimAnonymousCv(req("10.0.0.2"), `browser-${now}-c`, now)).toBeNull();
    expect(claimAnonymousCv(req("10.0.0.2"), `browser-${now}-b`, now + 86_400_001)).toBeNull();
  });
});
