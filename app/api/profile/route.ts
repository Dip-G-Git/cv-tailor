import { eq } from "drizzle-orm";
import { z } from "zod";
import { errorResponse } from "@/lib/apiError";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/db/applications";
import { userProfiles } from "@/lib/db/schema";

/** The profile details the user edits on the profile page. */
export const ProfileDetailsSchema = z.object({
  displayName: z.string().max(200),
  phone: z.string().max(60),
  location: z.string().max(200),
  linkedin: z.string().max(300),
});

/** Returns the signed-in user's saved profile details, or null if none are saved yet. */
export async function GET() {
  try {
    const u = await requireUser();
    if ("error" in u) return u.error;
    const [row] = await db().select().from(userProfiles).where(eq(userProfiles.userId, u.userId));
    const parsed = row ? ProfileDetailsSchema.safeParse(row.details) : null;
    return Response.json({ details: parsed?.success ? parsed.data : null });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Saves the signed-in user's profile details. The owner always comes from the session. */
export async function PUT(request: Request) {
  try {
    const u = await requireUser();
    if ("error" in u) return u.error;
    const details = ProfileDetailsSchema.parse(await request.json());
    const now = new Date();
    await db()
      .insert(userProfiles)
      .values({ userId: u.userId, details, updatedAt: now })
      .onConflictDoUpdate({ target: userProfiles.userId, set: { details, updatedAt: now } });
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
