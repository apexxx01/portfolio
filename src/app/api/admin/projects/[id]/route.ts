import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { goneResources, projects, projectSlugHistory } from "@/db/schema";
import { adminProjectUpdateSchema } from "@/lib/api/schemas";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";
import { revalidateProject } from "@/lib/cache/revalidate";
import { jsonError } from "@/lib/http/response";

export const dynamic = "force-dynamic";

function parseId(raw: string): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const projectId = parseId(id);
  if (!projectId) return jsonError(400, "INVALID_ID", "Invalid project ID");

  const db = getDb();
  const [row] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
  if (!row) return jsonError(404, "NOT_FOUND", "Project not found");

  return NextResponse.json({ data: row }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const projectId = parseId(id);
  if (!projectId) return jsonError(400, "INVALID_ID", "Invalid project ID");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Invalid JSON body");
  }

  const parsed = adminProjectUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid project update", parsed.error.flatten());
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!existing) return jsonError(404, "NOT_FOUND", "Project not found");

  const nextSlug = parsed.data.slug ? parsed.data.slug.toLowerCase() : existing.slug;

  if (nextSlug !== existing.slug) {
    await db
      .insert(projectSlugHistory)
      .values({
        projectId: existing.id,
        oldSlug: existing.slug,
      })
      .onConflictDoNothing();
  }

  const [updated] = await db
    .update(projects)
    .set({
      ...parsed.data,
      slug: nextSlug,
      startedAt:
        parsed.data.startedAt !== undefined
          ? parsed.data.startedAt
            ? new Date(parsed.data.startedAt)
            : null
          : existing.startedAt,
      shippedAt:
        parsed.data.shippedAt !== undefined
          ? parsed.data.shippedAt
            ? new Date(parsed.data.shippedAt)
            : null
          : existing.shippedAt,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, projectId))
    .returning();

  await recordAuditLog({
    actor: auth.session.login,
    action: "project.update",
    entityType: "project",
    entityId: String(projectId),
    diff: {
      before: { slug: existing.slug, status: existing.status, featured: existing.featured },
      after: parsed.data,
    },
  });

  revalidateProject(nextSlug, existing.slug);

  return NextResponse.json({ data: updated }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  const projectId = parseId(id);
  if (!projectId) return jsonError(400, "INVALID_ID", "Invalid project ID");

  const db = getDb();
  const [existing] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!existing) return jsonError(404, "NOT_FOUND", "Project not found");

  const hardDelete = request.nextUrl.searchParams.get("hard") === "true";

  if (hardDelete) {
    await db.delete(projects).where(eq(projects.id, projectId));
  } else {
    await db
      .update(projects)
      .set({ deletedAt: new Date(), updatedAt: new Date() })
      .where(eq(projects.id, projectId));
  }

  await db
    .insert(goneResources)
    .values({
      path: `/projects/${existing.slug}`,
      reason: "Removed by admin",
    })
    .onConflictDoNothing();

  await recordAuditLog({
    actor: auth.session.login,
    action: hardDelete ? "project.hard_delete" : "project.soft_delete",
    entityType: "project",
    entityId: String(projectId),
    diff: { slug: existing.slug },
  });

  revalidateProject(existing.slug);

  return NextResponse.json(
    { ok: true, id: projectId, hardDelete },
    { headers: { "Cache-Control": "no-store" } },
  );
}
