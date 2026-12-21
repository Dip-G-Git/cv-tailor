import "server-only";
import { requireUser } from "@/lib/db/applications";

/** A browser id made by the page: 20 to 64 letters, digits or dashes. */
const ANON_ID = /^[A-Za-z0-9-]{20,64}$/;
export const ANON_PREFIX = "anon:";

/**
 * The signed-in user's id. Without a session, a request carrying a browser id gets an anonymous id
 * instead, so the AI steps work for visitors. Anything else still gets a 401.
 */
export async function requireUserOrAnonymous(request: Request): Promise<{ userId: string } | { error: Response }> {
  const user = await requireUser();
  if (!("error" in user)) return user;
  const anonId = request.headers.get("x-anon-id") ?? "";
  if (!ANON_ID.test(anonId)) return user;
  return { userId: `${ANON_PREFIX}${anonId}` };
}

export const isAnonymous = (userId: string) => userId.startsWith(ANON_PREFIX);
