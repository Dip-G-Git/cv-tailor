import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Reuse one connection pool across dev hot reloads.
const g = globalThis as unknown as { __pg?: ReturnType<typeof postgres> };

function client() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  // prepare:false is required for Supabase's transaction pooler (port 6543).
  return (g.__pg ??= postgres(url, { prepare: false, max: 5 }));
}

export const db = () => drizzle(client(), { schema });
