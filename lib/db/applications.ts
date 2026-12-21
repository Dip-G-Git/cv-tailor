import "server-only";
import { z } from "zod";
import { auth } from "@/auth";

/** Returns the signed-in user's id, or a 401 response. */
export async function requireUser(): Promise<{ userId: string } | { error: Response }> {
  const userId = (await auth())?.user?.id;
  if (!userId) return { error: Response.json({ error: "Not signed in." }, { status: 401 }) };
  return { userId };
}

export const MAX_BODY_BYTES = 2_000_000;

/** The session is validated structurally only; its content is the client's own data. */
export const AppUpsertSchema = z.object({
  label: z.string().max(300),
  url: z.string().max(2000),
  company: z.string().max(300).optional(),
  createdAt: z.number().int().positive(),
  updatedAt: z.number().int().positive(),
  session: z.record(z.string(), z.unknown()),
});

export const IdSchema = z.uuid();
