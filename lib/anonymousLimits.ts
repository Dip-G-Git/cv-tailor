import "server-only";

/**
 * Caps on CVs made without signing in. A browser gets a few per day and an IP gets a few more, so one
 * visitor cannot spend much on the AI. The counts live in this server process: they reset on a deploy
 * and are not shared between instances, so the caps are a brake, not a hard ceiling.
 */
export const ANON_CV_PER_BROWSER_PER_DAY = Number(process.env.ANON_CV_PER_BROWSER_PER_DAY || 2);
export const ANON_CV_PER_IP_PER_DAY = Number(process.env.ANON_CV_PER_IP_PER_DAY || 10);

const DAY_MS = 86_400_000;
const counts = new Map<string, { count: number; resetAt: number }>();

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

function current(key: string, now: number): number {
  const e = counts.get(key);
  return !e || e.resetAt <= now ? 0 : e.count;
}

function bump(key: string, now: number): void {
  const e = counts.get(key);
  if (!e || e.resetAt <= now) counts.set(key, { count: 1, resetAt: now + DAY_MS });
  else e.count++;
  if (counts.size > 10_000) {
    for (const [k, v] of counts) if (v.resetAt <= now) counts.delete(k);
  }
}

/**
 * Counts one new anonymous CV against this browser and this IP. Returns a 429 response when either is
 * over its cap; nothing is counted in that case.
 */
export function claimAnonymousCv(request: Request, browserKey: string, now = Date.now()): Response | null {
  const browser = `browser:${browserKey}`;
  const ip = `ip:${clientIp(request)}`;
  if (current(browser, now) >= ANON_CV_PER_BROWSER_PER_DAY || current(ip, now) >= ANON_CV_PER_IP_PER_DAY) {
    return Response.json(
      { error: "You have used today's free CVs. Log in to keep going. Your work will carry over.", limit: true },
      { status: 429 },
    );
  }
  bump(browser, now);
  bump(ip, now);
  return null;
}
