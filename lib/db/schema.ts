import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** One job application: label, job URL and the whole working session (profile, JD, CV history, chat, scores). */
export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey(),
    /** Google account id (the `sub` claim), set from the signed-in session, never from the client. */
    userId: text("user_id").notNull(),
    label: text("label").notNull().default(""),
    url: text("url").notNull().default(""),
    session: jsonb("session").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("applications_user_idx").on(t.userId, t.updatedAt)],
);
