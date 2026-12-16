import { getDb, type Database } from "@/db";
import { auditLogs } from "@/db/schema";
import { logger } from "@/lib/logger";

export async function recordAuditLog(
  entry: {
    actor: string;
    action: string;
    entityType: string;
    entityId: string;
    diff?: Record<string, unknown>;
  },
  db: Database = getDb(),
): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actor: entry.actor,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      diff: entry.diff ?? null,
    });
  } catch (err) {
    logger.error("audit_log_write_failed", {
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      err,
    });
  }
}
