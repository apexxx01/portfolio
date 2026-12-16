import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { profile } from "@/db/schema";
import { adminProfileUpdateSchema } from "@/lib/api/schemas";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";
import { revalidateProfile } from "@/lib/cache/revalidate";
import { jsonError } from "@/lib/http/response";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  const db = getDb();
  const [row] = await db.select().from(profile).where(eq(profile.id, 1)).limit(1);
  return NextResponse.json({ data: row ?? null }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Invalid JSON body");
  }

  const parsed = adminProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid profile update", parsed.error.flatten());
  }

  const db = getDb();
  const [existing] = await db.select().from(profile).where(eq(profile.id, 1)).limit(1);
  if (!existing) {
    return jsonError(404, "NOT_FOUND", "Profile row not initialized; run seed first");
  }

  const [updated] = await db
    .update(profile)
    .set({
      ...parsed.data,
      socialLinks: parsed.data.socialLinks
        ? { ...existing.socialLinks, ...parsed.data.socialLinks }
        : existing.socialLinks,
      updatedAt: new Date(),
    })
    .where(eq(profile.id, 1))
    .returning();

  await recordAuditLog({
    actor: auth.session.login,
    action: "profile.update",
    entityType: "profile",
    entityId: "1",
    diff: parsed.data,
  });

  revalidateProfile();

  return NextResponse.json({ data: updated }, { headers: { "Cache-Control": "no-store" } });
}
