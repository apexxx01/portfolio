import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { contactMessages } from "@/db/schema";
import { adminMessageUpdateSchema } from "@/lib/api/schemas";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";
import { jsonError } from "@/lib/http/response";

export const dynamic = "force-dynamic";

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const messageId = parseId(id);
  if (!messageId) return jsonError(400, "INVALID_ID", "Invalid message ID");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Invalid JSON body");
  }

  const parsed = adminMessageUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid message status", parsed.error.flatten());
  }

  const db = getDb();
  const [updated] = await db
    .update(contactMessages)
    .set({ status: parsed.data.status })
    .where(eq(contactMessages.id, messageId))
    .returning();

  if (!updated) return jsonError(404, "NOT_FOUND", "Message not found");

  await recordAuditLog({
    actor: auth.session.login,
    action: "message.update",
    entityType: "contact_message",
    entityId: String(messageId),
    diff: { status: parsed.data.status },
  });

  return NextResponse.json({ data: updated }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const messageId = parseId(id);
  if (!messageId) return jsonError(400, "INVALID_ID", "Invalid message ID");

  const db = getDb();
  const [deleted] = await db
    .delete(contactMessages)
    .where(eq(contactMessages.id, messageId))
    .returning({ id: contactMessages.id });

  if (!deleted) return jsonError(404, "NOT_FOUND", "Message not found");

  await recordAuditLog({
    actor: auth.session.login,
    action: "message.delete",
    entityType: "contact_message",
    entityId: String(messageId),
  });

  return NextResponse.json({ ok: true, id: messageId }, { headers: { "Cache-Control": "no-store" } });
}
