import { and, desc, eq, isNull, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { goneResources, writing, type WritingPost } from "@/db/schema";
import { withLkgFallback } from "@/lib/cache/lkg";

export interface PublicWritingPost {
  id: number;
  externalId: string;
  slug: string;
  title: string;
  description: string;
  bodyMarkdown: string;
  canonicalUrl: string | null;
  devtoUrl: string;
  tags: string[];
  publishedAt: string | null;
  readingTimeMinutes: number | null;
  coverImageUrl: string | null;
  syncedAt: string;
}

export type WritingLookupResult =
  | { kind: "found"; post: PublicWritingPost }
  | { kind: "gone"; reason: string }
  | { kind: "not_found" };

export function serializeWritingPost(row: WritingPost): PublicWritingPost {
  return {
    id: row.id,
    externalId: row.externalId,
    slug: row.slug,
    title: row.title,
    description: row.description,
    bodyMarkdown: row.bodyMarkdown,
    canonicalUrl: row.canonicalUrl,
    devtoUrl: row.devtoUrl,
    tags: row.tags ?? [],
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    readingTimeMinutes: row.readingTimeMinutes,
    coverImageUrl: row.coverImageUrl,
    syncedAt: row.syncedAt.toISOString(),
  };
}

export async function listWriting(options: {
  tag?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{
  items: PublicWritingPost[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  degraded: boolean;
}> {
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(100, Math.max(1, options.limit ?? 20));
  const offset = (page - 1) * limit;
  const cacheKey = `writing:${JSON.stringify({ tag: options.tag, page, limit })}`;

  const { data, degraded } = await withLkgFallback(
    cacheKey,
    async () => {
      const db = getDb();
      const conditions: SQL[] = [isNull(writing.deletedAt)];
      if (options.tag) {
        conditions.push(sql`${options.tag} = ANY(${writing.tags})`);
      }
      const whereClause = and(...conditions);

      const [rows, countRows] = await Promise.all([
        db
          .select()
          .from(writing)
          .where(whereClause)
          .orderBy(desc(writing.publishedAt), desc(writing.id))
          .limit(limit)
          .offset(offset),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(writing)
          .where(whereClause),
      ]);

      return {
        items: rows.map(serializeWritingPost),
        total: countRows[0]?.count ?? 0,
      };
    },
    () => ({ items: [], total: 0 }),
  );

  return {
    items: data.items,
    total: data.total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(data.total / limit)),
    degraded,
  };
}

export async function getWritingBySlug(slug: string): Promise<WritingLookupResult> {
  const normalized = slug.trim().toLowerCase();
  try {
    const db = getDb();
    const [row] = await db
      .select()
      .from(writing)
      .where(eq(writing.slug, normalized))
      .limit(1);

    if (row) {
      if (row.deletedAt !== null) {
        return { kind: "gone", reason: "Post has been removed" };
      }
      return { kind: "found", post: serializeWritingPost(row) };
    }

    const [goneRow] = await db
      .select()
      .from(goneResources)
      .where(eq(goneResources.path, `/writing/${normalized}`))
      .limit(1);

    if (goneRow) {
      return { kind: "gone", reason: goneRow.reason || "Resource removed" };
    }

    return { kind: "not_found" };
  } catch {
    return { kind: "not_found" };
  }
}
