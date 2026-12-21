import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import * as schema from "@/lib/db/schema";

/**
 * A real Postgres (PGlite, in-process) with the project's own migrations applied,
 * so tests run the same SQL as production without a database server.
 */
let client: PGlite | null = null;
let db: PgliteDatabase<typeof schema> | null = null;

const MIGRATIONS = fileURLToPath(new URL("../../drizzle/", import.meta.url));

export async function setupTestDb(): Promise<PgliteDatabase<typeof schema>> {
  if (db) return db;
  client = new PGlite();
  for (const file of readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort()) {
    await client.exec(readFileSync(MIGRATIONS + file, "utf8"));
  }
  db = drizzle(client, { schema });
  return db;
}

/** Used by the app's `db()` accessor (mocked in each test file). */
export function testDb(): PgliteDatabase<typeof schema> {
  if (!db) throw new Error("Call setupTestDb() in beforeAll first.");
  return db;
}

export async function clearTestDb(): Promise<void> {
  await client?.exec("TRUNCATE applications, user_plans, user_monthly_usage, user_profiles");
}

export async function closeTestDb(): Promise<void> {
  await client?.close();
  client = null;
  db = null;
}
