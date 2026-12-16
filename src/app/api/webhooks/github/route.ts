import { and, isNotNull, isNull } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { revalidateProject } from "@/lib/cache/revalidate";
import { jsonError } from "@/lib/http/response";
import { parseGitHubRepoUrl } from "@/lib/integrations/github";
import { logger } from "@/lib/logger";
import { verifyGitHubWebhookSignature } from "@/lib/security/cron-auth";

export const dynamic = "force-dynamic";

const githubPushPayloadSchema = z.object({
  ref: z.string().optional(),
  repository: z
    .object({
      full_name: z.string().optional(),
      html_url: z.string().optional(),
    })
    .optional(),
});

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyGitHubWebhookSignature(rawBody, signature)) {
    return jsonError(401, "INVALID_SIGNATURE", "Invalid webhook signature");
  }

  const event = request.headers.get("x-github-event") ?? "unknown";
  if (event === "ping") {
    return NextResponse.json({ ok: true, event: "ping" });
  }
  if (event !== "push") {
    return NextResponse.json({ ok: true, ignored: true, event });
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return jsonError(400, "INVALID_JSON", "Malformed JSON payload");
  }

  const parsed = githubPushPayloadSchema.safeParse(parsedJson);
  if (!parsed.success) {
    return jsonError(400, "INVALID_PAYLOAD", "Invalid GitHub push payload");
  }

  const fullName = parsed.data.repository?.full_name?.toLowerCase();
  if (!fullName) {
    return NextResponse.json({ ok: true, revalidated: [] });
  }

  const revalidatedSlugs: string[] = [];
  const revalidatedTags: string[] = [];

  try {
    const db = getDb();
    const rows = await db
      .select({ slug: projects.slug, repoUrl: projects.repoUrl })
      .from(projects)
      .where(and(isNull(projects.deletedAt), isNotNull(projects.repoUrl)));

    for (const row of rows) {
      const slugInfo = parseGitHubRepoUrl(row.repoUrl);
      if (!slugInfo) continue;
      const candidate = `${slugInfo.owner}/${slugInfo.repo}`.toLowerCase();
      if (candidate === fullName) {
        const tags = revalidateProject(row.slug);
        revalidatedSlugs.push(row.slug);
        revalidatedTags.push(...tags);
      }
    }
  } catch (err) {
    logger.error("github_webhook_db_failed", { err });
    return jsonError(503, "DB_UNAVAILABLE", "Could not resolve affected projects");
  }

  logger.info("github_webhook_revalidated", {
    repo: fullName,
    slugs: revalidatedSlugs,
  });

  return NextResponse.json(
    {
      ok: true,
      revalidatedSlugs,
      revalidatedTags: Array.from(new Set(revalidatedTags)),
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
