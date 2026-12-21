import { and, eq } from "drizzle-orm";
import { errorResponse } from "@/lib/apiError";
import { db } from "@/lib/db";
import { AppUpsertSchema, IdSchema, MAX_BODY_BYTES, requireUser } from "@/lib/db/applications";
import { applications } from "@/lib/db/schema";

type Ctx = { params: Promise<{ id: string }> };

/** Creates or updates one application. The owner always comes from the session. */
export async function PUT(request: Request, { params }: Ctx) {
  try {
    const u = await requireUser();
    if ("error" in u) return u.error;
    const id = IdSchema.parse((await params).id);

    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) return Response.json({ error: "Application is too large to save." }, { status: 413 });
    const body = AppUpsertSchema.parse(JSON.parse(text));

    const values = {
      label: body.label,
      url: body.url,
      company: body.company ?? "",
      session: body.session,
      updatedAt: new Date(body.updatedAt),
    };
    // The WHERE on the conflict update stops one user from overwriting another user's row id.
    const res = await db()
      .insert(applications)
      .values({ id, userId: u.userId, createdAt: new Date(body.createdAt), ...values })
      .onConflictDoUpdate({ target: applications.id, set: values, setWhere: eq(applications.userId, u.userId) })
      .returning({ id: applications.id });
    if (res.length === 0) return Response.json({ error: "Not found." }, { status: 404 });
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(_request: Request, { params }: Ctx) {
  try {
    const u = await requireUser();
    if ("error" in u) return u.error;
    const id = IdSchema.parse((await params).id);
    await db().delete(applications).where(and(eq(applications.id, id), eq(applications.userId, u.userId)));
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
