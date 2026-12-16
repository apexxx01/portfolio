import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { adminReorderSchema } from "@/lib/api/schemas";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";
import { revalidateProject } from "@/lib/cache/revalidate";
import { jsonError } from "@/lib/http/response";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Invalid JSON body");
  }

  const parsed = adminReorderSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid reorder payload", parsed.error.flatten());
  }

  const db = getDb();
  await db.transaction(async (tx) => {
    for (const item of parsed.data.items) {
      await tx
        .update(projects)
        .set({ sortOrder: item.sortOrder, updatedAt: new Date() })
        .where(eq(projects.id, item.id));
    }
  });

  await recordAuditLog({
    actor: auth.session.login,
    action: "project.reorder",
    entityType: "project",
    entityId: "batch",
    diff: { count: parsed.data.items.length, items: parsed.data.items },
  });

  revalidateProject("*");

  return NextResponse.json(
    { ok: true, updated: parsed.data.items.length },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
