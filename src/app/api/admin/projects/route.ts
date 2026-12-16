import { asc } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { adminProjectCreateSchema } from "@/lib/api/schemas";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";
import { revalidateProject } from "@/lib/cache/revalidate";
import { jsonError } from "@/lib/http/response";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  const db = getDb();
  const rows = await db
    .select()
    .from(projects)
    .orderBy(asc(projects.sortOrder), asc(projects.id));

  return NextResponse.json(
    { data: rows },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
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

  const parsed = adminProjectCreateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid project payload", parsed.error.flatten());
  }

  const db = getDb();
  const [created] = await db
    .insert(projects)
    .values({
      ...parsed.data,
      slug: parsed.data.slug.toLowerCase(),
      startedAt: parsed.data.startedAt ? new Date(parsed.data.startedAt) : null,
      shippedAt: parsed.data.shippedAt ? new Date(parsed.data.shippedAt) : null,
    })
    .returning();

  if (!created) {
    return jsonError(500, "CREATE_FAILED", "Could not create project");
  }

  await recordAuditLog({
    actor: auth.session.login,
    action: "project.create",
    entityType: "project",
    entityId: String(created.id),
    diff: { slug: created.slug, title: created.title },
  });

  revalidateProject(created.slug);

  return NextResponse.json(
    { data: created },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
