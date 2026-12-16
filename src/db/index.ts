import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";
import { getEnv } from "@/lib/env";

export type Database = NodePgDatabase<typeof schema>;

declare global {
  var __portfolioPgPool: Pool | undefined;
  var __portfolioDb: Database | undefined;
}

export function getPool(): Pool {
  if (!globalThis.__portfolioPgPool) {
    const env = getEnv();
    globalThis.__portfolioPgPool = new Pool({
      connectionString: env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    });
  }
  return globalThis.__portfolioPgPool;
}

export function getDb(): Database {
  if (!globalThis.__portfolioDb) {
    globalThis.__portfolioDb = drizzle(getPool(), { schema });
  }
  return globalThis.__portfolioDb;
}

export async function closeDb(): Promise<void> {
  if (globalThis.__portfolioPgPool) {
    await globalThis.__portfolioPgPool.end();
    globalThis.__portfolioPgPool = undefined;
    globalThis.__portfolioDb = undefined;
  }
}
