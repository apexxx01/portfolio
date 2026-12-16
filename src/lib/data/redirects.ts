import { asc, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { goneResources, redirects, type Redirect } from "@/db/schema";
import { SEED_REDIRECTS } from "@/db/seed-data";
import { withLkgFallback } from "@/lib/cache/lkg";

export interface PublicRedirect {
  id: number;
  slug: string;
  targetUrl: string;
  statusCode: number;
  isActive: boolean;
  description: string;
  clickCount: number;
}

function serializeRedirect(row: Redirect): PublicRedirect {
  return {
    id: row.id,
    slug: row.slug,
    targetUrl: row.targetUrl,
    statusCode: row.statusCode,
    isActive: row.isActive,
    description: row.description,
    clickCount: row.clickCount,
  };
}

export async function getRedirectBySlug(slug: string): Promise<PublicRedirect | null> {
  const normalized = slug.trim().toLowerCase();
  const { data } = await withLkgFallback<PublicRedirect | null>(
    `redirect:${normalized}`,
    async () => {
      const db = getDb();
      const [row] = await db
        .select()
        .from(redirects)
        .where(eq(redirects.slug, normalized))
        .limit(1);
      return row ? serializeRedirect(row) : null;
    },
    () => {
      const match = SEED_REDIRECTS.find((r) => r.slug === normalized);
      return match
        ? {
            id: 0,
            slug: match.slug,
            targetUrl: match.targetUrl,
            statusCode: match.statusCode,
            isActive: match.isActive,
            description: match.description,
            clickCount: 0,
          }
        : null;
    },
  );

  return data && data.isActive ? data : null;
}

export async function incrementRedirectClicks(slug: string): Promise<void> {
  try {
    const db = getDb();
    await db
      .update(redirects)
      .set({ clickCount: sql`${redirects.clickCount} + 1` })
      .where(eq(redirects.slug, slug.trim().toLowerCase()));
  } catch {
    // Non-fatal counter update
  }
}

export async function listRedirects(): Promise<PublicRedirect[]> {
  const { data } = await withLkgFallback<PublicRedirect[]>(
    "redirects:all",
    async () => {
      const db = getDb();
      const rows = await db.select().from(redirects).orderBy(asc(redirects.slug));
      return rows.map(serializeRedirect);
    },
    () =>
      SEED_REDIRECTS.map((r, idx) => ({
        id: idx + 1,
        slug: r.slug,
        targetUrl: r.targetUrl,
        statusCode: r.statusCode,
        isActive: r.isActive,
        description: r.description,
        clickCount: 0,
      })),
  );
  return data;
}

export async function checkGonePath(path: string): Promise<string | null> {
  try {
    const db = getDb();
    const [row] = await db
      .select({ reason: goneResources.reason })
      .from(goneResources)
      .where(eq(goneResources.path, path))
      .limit(1);
    return row ? row.reason || "Gone" : null;
  } catch {
    return null;
  }
}
