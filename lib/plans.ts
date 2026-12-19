import "server-only";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { userPlans } from "./db/schema";
import { modelsForPlan } from "./llm";

export type Plan = "free" | "paid";

/** The user's plan. A user without a row is on the free plan. */
export async function planFor(userId: string): Promise<Plan> {
  const [row] = await db().select({ plan: userPlans.plan }).from(userPlans).where(eq(userPlans.userId, userId)).limit(1);
  return row?.plan === "paid" ? "paid" : "free";
}

/** Models for this user's AI calls: parse and write. */
export async function modelsFor(userId: string) {
  return modelsForPlan(await planFor(userId));
}
