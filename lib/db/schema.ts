import { boolean, index, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Free users: whether their one premium (Sonnet) CV for a calendar month (UTC, YYYY-MM) has been used. */
export const userMonthlyUsage = pgTable(
  "user_monthly_usage",
  {
    userId: text("user_id").notNull(),
    month: text("month").notNull(),
    premiumUsed: boolean("premium_used").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.userId, t.month] })],
);

/** Plan per user. No row means "free". Set plan = 'paid' by hand; no payments are integrated. */
export const userPlans = pgTable("user_plans", {
  userId: text("user_id").primaryKey(),
  plan: text("plan").notNull().default("free"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** The candidate details the user edits on the profile page (name, phone, location, LinkedIn). */
export const userProfiles = pgTable("user_profiles", {
  userId: text("user_id").primaryKey(),
  details: jsonb("details").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One job application: label, job URL and the whole working session (profile, JD, CV history, chat, scores). */
export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey(),
    /** Google account id (the `sub` claim), set from the signed-in session, never from the client. */
    userId: text("user_id").notNull(),
    label: text("label").notNull().default(""),
    url: text("url").notNull().default(""),
    /** Company the role is with (shared by all CVs of the same record). */
    company: text("company").notNull().default(""),
    session: jsonb("session").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("applications_user_idx").on(t.userId, t.updatedAt)],
);
