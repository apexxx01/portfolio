import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  let dbStatus: "ok" | "down" = "ok";

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
  } catch (err) {
    dbStatus = "down";
    logger.error("health_check_db_failed", { err });
  }

  const healthy = dbStatus === "ok";
  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      checks: {
        database: dbStatus,
      },
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    },
    {
      status: healthy ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
