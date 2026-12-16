import { asc } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { redirects } from "@/db/schema";
import { adminRedirectCreateSchema } from "@/lib/api/schemas";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";
import { revalidateRedirects } from "@/lib/cache/revalidate";
import { jsonError } from "@/lib/http/response";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  const db = getDb();
  const rows = await db.select().from(redirects).orderBy(asc(redirects.slug));
  return NextResponse.json({ data: rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Invalid JSON body");
  }

  const parsed = adminRedirectCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid redirect payload", parsed.error.flatten());
  }

  const db = getDb();
  const [created] = await db
    .insert(redirects)
    .values({
      ...parsed.data,
      slug: parsed.data.slug.toLowerCase(),
    })
    .returning();

  if (!created) return jsonError(500, "CREATE_FAILED", "Could not create redirect");

  await recordAuditLog({
    actor: auth.session.login,
    action: "redirect.create",
    entityType: "redirect",
    entityId: String(created.id),
    diff: { slug: created.slug, targetUrl: created.targetUrl },
  });

  revalidateRedirects();

  return NextResponse.json(
    { data: created },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
