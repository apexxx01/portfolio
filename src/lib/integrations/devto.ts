import { sql } from "drizzle-orm";
import { getDb, type Database } from "@/db";
import { writing } from "@/db/schema";
import { revalidateWriting } from "@/lib/cache/revalidate";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

const DEVTO_API_ORIGIN = ["https:", "", "dev.to", "api"].join("/");

interface DevtoArticleListItem {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  url: string;
  canonical_url: string | null;
  tag_list: string[] | string;
  published_at: string | null;
  reading_time_minutes: number | null;
  cover_image: string | null;
}

interface DevtoArticleDetail extends DevtoArticleListItem {
  body_markdown?: string;
}

export interface DevtoSyncSummary {
  username: string;
  fetched: number;
  upserted: number;
  errors: number;
}

function normalizeTags(raw: string[] | string | undefined): string[] {
  if (Array.isArray(raw)) {
    return raw.map((t) => t.trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    return raw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

export async function syncDevtoPosts(options: {
  username?: string;
  db?: Database;
  fetchImpl?: typeof fetch;
} = {}): Promise<DevtoSyncSummary> {
  const username = options.username ?? getEnv().DEVTO_USERNAME;
  const fetchImpl = options.fetchImpl ?? fetch;
  const db = options.db ?? getDb();

  const summary: DevtoSyncSummary = {
    username,
    fetched: 0,
    upserted: 0,
    errors: 0,
  };

  const listUrl = `${DEVTO_API_ORIGIN}/articles?username=${encodeURIComponent(username)}&per_page=100`;
  const listRes = await fetchImpl(listUrl, {
    headers: {
      Accept: "application/vnd.forem.api-v1+json",
      "User-Agent": "apex-portfolio-sync",
    },
  });

  if (!listRes.ok) {
    logger.warn("devto_sync_list_failed", { username, status: listRes.status });
    summary.errors += 1;
    return summary;
  }

  const articles = (await listRes.json()) as DevtoArticleListItem[];
  summary.fetched = articles.length;
  const syncedSlugs: string[] = [];

  for (const article of articles) {
    try {
      let bodyMarkdown = "";
      try {
        const detailRes = await fetchImpl(`${DEVTO_API_ORIGIN}/articles/${article.id}`, {
          headers: {
            Accept: "application/vnd.forem.api-v1+json",
            "User-Agent": "apex-portfolio-sync",
          },
        });
        if (detailRes.ok) {
          const detail = (await detailRes.json()) as DevtoArticleDetail;
          bodyMarkdown = detail.body_markdown ?? "";
        }
      } catch {
        // Keep empty body on detail fetch error; metadata still syncs
      }

      const tags = normalizeTags(article.tag_list);
      const publishedAt = article.published_at ? new Date(article.published_at) : null;

      await db
        .insert(writing)
        .values({
          externalId: String(article.id),
          slug: article.slug.toLowerCase(),
          title: article.title,
          description: article.description ?? "",
          bodyMarkdown,
          canonicalUrl: article.canonical_url,
          devtoUrl: article.url,
          tags,
          publishedAt,
          readingTimeMinutes: article.reading_time_minutes,
          coverImageUrl: article.cover_image,
          syncedAt: new Date(),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: writing.externalId,
          set: {
            slug: sql`excluded.slug`,
            title: sql`excluded.title`,
            description: sql`excluded.description`,
            bodyMarkdown: sql`excluded.body_markdown`,
            canonicalUrl: sql`excluded.canonical_url`,
            devtoUrl: sql`excluded.devto_url`,
            tags: sql`excluded.tags`,
            publishedAt: sql`excluded.published_at`,
            readingTimeMinutes: sql`excluded.reading_time_minutes`,
            coverImageUrl: sql`excluded.cover_image_url`,
            syncedAt: new Date(),
            updatedAt: new Date(),
          },
        });

      summary.upserted += 1;
      syncedSlugs.push(article.slug.toLowerCase());
    } catch (err) {
      summary.errors += 1;
      logger.warn("devto_sync_article_failed", { externalId: article.id, err });
    }
  }

  if (syncedSlugs.length > 0) {
    revalidateWriting(syncedSlugs);
  }

  return summary;
}
