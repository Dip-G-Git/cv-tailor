import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "./db";
import { userMonthlyUsage, userPlans } from "./db/schema";
import { FREE_MODEL, modelsForPlan, WRITE_MODEL } from "./llm";

export type Plan = "free" | "paid";

/** The user's plan. A user without a row is on the free plan. */
export async function planFor(userId: string): Promise<Plan> {
  const [row] = await db().select({ plan: userPlans.plan }).from(userPlans).where(eq(userPlans.userId, userId)).limit(1);
  return row?.plan === "paid" ? "paid" : "free";
}

/**
 * Free users get one premium CV (Sonnet writing) per calendar month (UTC).
 * Claims it atomically: true only for the first claim of the month.
 */
export async function claimPremiumCv(userId: string): Promise<boolean> {
  const month = new Date().toISOString().slice(0, 7);
  await db().insert(userMonthlyUsage).values({ userId, month }).onConflictDoNothing();
  const claimed = await db()
    .update(userMonthlyUsage)
    .set({ premiumUsed: true })
    .where(and(eq(userMonthlyUsage.userId, userId), eq(userMonthlyUsage.month, month), eq(userMonthlyUsage.premiumUsed, false)))
    .returning({ userId: userMonthlyUsage.userId });
  return claimed.length > 0;
}

/**
 * Models for this user's AI calls. `cvGeneration` marks a CV generation (not a parse or refine):
 * a free user's first one each month gets the write model, the rest get the free model.
 */
export async function modelsFor(userId: string, opts: { cvGeneration?: boolean } = {}) {
  const plan = await planFor(userId);
  if (plan === "free" && opts.cvGeneration && (await claimPremiumCv(userId))) {
    return { parse: FREE_MODEL, write: WRITE_MODEL };
  }
  return modelsForPlan(plan);
}
