import { desc, eq } from "drizzle-orm";
import { errorResponse } from "@/lib/apiError";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/db/applications";
import { applications } from "@/lib/db/schema";

/** Lists the signed-in user's applications in the shape the client store uses. */
export async function GET() {
  try {
    const u = await requireUser();
    if ("error" in u) return u.error;
    const rows = await db().select().from(applications).where(eq(applications.userId, u.userId)).orderBy(desc(applications.updatedAt));
    return Response.json({
      apps: rows.map((r) => ({
        id: r.id,
        label: r.label,
        url: r.url,
        company: r.company,
        createdAt: r.createdAt.getTime(),
        updatedAt: r.updatedAt.getTime(),
        session: r.session,
      })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
