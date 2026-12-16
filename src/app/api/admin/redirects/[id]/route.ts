import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { redirects } from "@/db/schema";
import { adminRedirectUpdateSchema } from "@/lib/api/schemas";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";
import { revalidateRedirects } from "@/lib/cache/revalidate";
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
  const redirectId = parseId(id);
  if (!redirectId) return jsonError(400, "INVALID_ID", "Invalid redirect ID");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Invalid JSON body");
  }

  const parsed = adminRedirectUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid redirect update", parsed.error.flatten());
  }

  const db = getDb();
  const [updated] = await db
    .update(redirects)
    .set({
      ...parsed.data,
      ...(parsed.data.slug ? { slug: parsed.data.slug.toLowerCase() } : {}),
      updatedAt: new Date(),
    })
    .where(eq(redirects.id, redirectId))
    .returning();

  if (!updated) return jsonError(404, "NOT_FOUND", "Redirect not found");

  await recordAuditLog({
    actor: auth.session.login,
    action: "redirect.update",
    entityType: "redirect",
    entityId: String(redirectId),
    diff: parsed.data,
  });

  revalidateRedirects();

  return NextResponse.json({ data: updated }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const redirectId = parseId(id);
  if (!redirectId) return jsonError(400, "INVALID_ID", "Invalid redirect ID");

  const db = getDb();
  const [deleted] = await db
    .delete(redirects)
    .where(eq(redirects.id, redirectId))
    .returning();

  if (!deleted) return jsonError(404, "NOT_FOUND", "Redirect not found");

  await recordAuditLog({
    actor: auth.session.login,
    action: "redirect.delete",
    entityType: "redirect",
    entityId: String(redirectId),
    diff: { slug: deleted.slug },
  });

  revalidateRedirects();

  return NextResponse.json({ ok: true, id: redirectId }, { headers: { "Cache-Control": "no-store" } });
}
