import { sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { profile, projects, redirects } from "@/db/schema";
import {
  adminProfileUpdateSchema,
  adminProjectCreateSchema,
  adminRedirectCreateSchema,
} from "@/lib/api/schemas";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";
import {
  revalidateProfile,
  revalidateProject,
  revalidateRedirects,
} from "@/lib/cache/revalidate";
import { jsonError } from "@/lib/http/response";

export const dynamic = "force-dynamic";

const importSnapshotSchema = z.object({
  version: z.literal(1).optional(),
  profile: adminProfileUpdateSchema
    .extend({
      name: z.string().trim().min(1),
      handle: z.string().trim().min(1),
      location: z.string().trim().min(1),
    })
    .optional(),
  projects: z.array(adminProjectCreateSchema).optional().default([]),
  redirects: z.array(adminRedirectCreateSchema).optional().default([]),
});

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Invalid JSON body");
  }

  const parsed = importSnapshotSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid import snapshot", parsed.error.flatten());
  }

  const db = getDb();
  const counts = { profile: 0, projects: 0, redirects: 0 };

  await db.transaction(async (tx) => {
    if (parsed.data.profile) {
      await tx
        .insert(profile)
        .values({
          id: 1,
          name: parsed.data.profile.name,
          handle: parsed.data.profile.handle,
          location: parsed.data.profile.location,
          bio: parsed.data.profile.bio ?? "",
          socialLinks: parsed.data.profile.socialLinks ?? {},
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: profile.id,
          set: {
            name: sql`excluded.name`,
            handle: sql`excluded.handle`,
            location: sql`excluded.location`,
            bio: sql`excluded.bio`,
            socialLinks: sql`excluded.social_links`,
            updatedAt: new Date(),
          },
        });
      counts.profile = 1;
    }

    for (const item of parsed.data.projects) {
      await tx
        .insert(projects)
        .values({
          ...item,
          slug: item.slug.toLowerCase(),
          startedAt: item.startedAt ? new Date(item.startedAt) : null,
          shippedAt: item.shippedAt ? new Date(item.shippedAt) : null,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: projects.slug,
          set: {
            title: sql`excluded.title`,
            tagline: sql`excluded.tagline`,
            longDescription: sql`excluded.long_description`,
            status: sql`excluded.status`,
            featured: sql`excluded.featured`,
            sortOrder: sql`excluded.sort_order`,
            liveUrl: sql`excluded.live_url`,
            repoUrl: sql`excluded.repo_url`,
            repoIsPublic: sql`excluded.repo_is_public`,
            demoVideoUrl: sql`excluded.demo_video_url`,
            writeupUrl: sql`excluded.writeup_url`,
            tags: sql`excluded.tags`,
            techStack: sql`excluded.tech_stack`,
            hackathon: sql`excluded.hackathon`,
            startedAt: sql`excluded.started_at`,
            shippedAt: sql`excluded.shipped_at`,
            coverImageUrl: sql`excluded.cover_image_url`,
            coverImageAlt: sql`excluded.cover_image_alt`,
            isDraft: sql`excluded.is_draft`,
            deletedAt: null,
            updatedAt: new Date(),
          },
        });
      counts.projects += 1;
    }

    for (const redirect of parsed.data.redirects) {
      await tx
        .insert(redirects)
        .values({
          ...redirect,
          slug: redirect.slug.toLowerCase(),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: redirects.slug,
          set: {
            targetUrl: sql`excluded.target_url`,
            statusCode: sql`excluded.status_code`,
            isActive: sql`excluded.is_active`,
            description: sql`excluded.description`,
            updatedAt: new Date(),
          },
        });
      counts.redirects += 1;
    }
  });

  await recordAuditLog({
    actor: auth.session.login,
    action: "content.import",
    entityType: "snapshot",
    entityId: "full",
    diff: counts,
  });

  revalidateProfile();
  revalidateProject("*");
  revalidateRedirects();

  return NextResponse.json(
    { ok: true, imported: counts },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
