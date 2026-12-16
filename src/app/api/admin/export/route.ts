import { asc } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import {
  goneResources,
  profile,
  projects,
  projectSlugHistory,
  redirects,
  writing,
} from "@/db/schema";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  const db = getDb();
  const [profileRows, projectRows, slugHistoryRows, redirectRows, writingRows, goneRows] =
    await Promise.all([
      db.select().from(profile),
      db.select().from(projects).orderBy(asc(projects.sortOrder), asc(projects.id)),
      db.select().from(projectSlugHistory),
      db.select().from(redirects).orderBy(asc(redirects.slug)),
      db.select().from(writing),
      db.select().from(goneResources),
    ]);

  await recordAuditLog({
    actor: auth.session.login,
    action: "content.export",
    entityType: "snapshot",
    entityId: "full",
    diff: {
      projects: projectRows.length,
      redirects: redirectRows.length,
      writing: writingRows.length,
    },
  });

  return NextResponse.json(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: profileRows[0] ?? null,
      projects: projectRows,
      projectSlugHistory: slugHistoryRows,
      redirects: redirectRows,
      writing: writingRows,
      goneResources: goneRows,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Content-Disposition": 'attachment; filename="portfolio-export.json"',
      },
    },
  );
}
