import {
  and,
  asc,
  desc,
  eq,
  isNull,
  sql,
  type SQL,
} from "drizzle-orm";
import { getDb } from "@/db";
import {
  goneResources,
  projects,
  projectSlugHistory,
  type Project,
  type ProjectStatus,
} from "@/db/schema";
import { SEED_PROJECTS } from "@/db/seed-data";
import { withLkgFallback } from "@/lib/cache/lkg";

export type ProjectSortField =
  | "sortOrder"
  | "title"
  | "startedAt"
  | "shippedAt"
  | "stars";

export interface ProjectListFilters {
  tag?: string;
  status?: ProjectStatus;
  featured?: boolean;
  hackathon?: string;
  sort?: ProjectSortField;
  order?: "asc" | "desc";
  page?: number;
  limit?: number;
  includeDrafts?: boolean;
}

export interface PublicProject {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  longDescription: string;
  status: ProjectStatus;
  effectiveStatus: ProjectStatus | "degraded";
  isLive: boolean;
  featured: boolean;
  sortOrder: number;
  liveUrl: string | null;
  repoUrl: string | null;
  repoIsPublic: boolean;
  demoVideoUrl: string | null;
  writeupUrl: string | null;
  tags: string[];
  techStack: string[];
  hackathon: string | null;
  startedAt: string | null;
  shippedAt: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  github: {
    stars: number | null;
    lastPushAt: string | null;
    languages: Record<string, number> | null;
    topics: string[];
    syncedAt: string | null;
  };
  health: {
    isHealthy: boolean;
    consecutiveFailures: number;
    lastCheckedAt: string | null;
  };
  isDraft: boolean;
  updatedAt: string;
}

export type ProjectLookupResult =
  | { kind: "found"; project: PublicProject; degraded: boolean }
  | { kind: "redirect"; toSlug: string }
  | { kind: "gone"; reason: string }
  | { kind: "not_found" };

export function computeEffectiveStatus(
  status: ProjectStatus,
  isHealthy: boolean,
): ProjectStatus | "degraded" {
  if (status === "live" && !isHealthy) {
    return "degraded";
  }
  return status;
}

export function serializeProject(row: Project): PublicProject {
  const effectiveStatus = computeEffectiveStatus(row.status, row.isHealthy);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    longDescription: row.longDescription,
    status: row.status,
    effectiveStatus,
    isLive: effectiveStatus === "live",
    featured: row.featured,
    sortOrder: row.sortOrder,
    liveUrl: row.liveUrl,
    repoUrl: row.repoIsPublic ? row.repoUrl : null,
    repoIsPublic: row.repoIsPublic,
    demoVideoUrl: row.demoVideoUrl,
    writeupUrl: row.writeupUrl,
    tags: row.tags ?? [],
    techStack: row.techStack ?? [],
    hackathon: row.hackathon,
    startedAt: row.startedAt ? row.startedAt.toISOString() : null,
    shippedAt: row.shippedAt ? row.shippedAt.toISOString() : null,
    coverImageUrl: row.coverImageUrl,
    coverImageAlt: row.coverImageAlt,
    github: {
      stars: row.githubStars,
      lastPushAt: row.githubLastPushAt ? row.githubLastPushAt.toISOString() : null,
      languages: row.githubLanguages ?? null,
      topics: row.githubTopics ?? [],
      syncedAt: row.githubSyncedAt ? row.githubSyncedAt.toISOString() : null,
    },
    health: {
      isHealthy: row.isHealthy,
      consecutiveFailures: row.consecutiveFailures,
      lastCheckedAt: row.lastCheckedAt ? row.lastCheckedAt.toISOString() : null,
    },
    isDraft: row.isDraft,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function seedProjectsFallback(): PublicProject[] {
  const now = new Date(0);
  return SEED_PROJECTS.map((item, idx) =>
    serializeProject({
      id: idx + 1,
      slug: item.slug,
      title: item.title,
      tagline: item.tagline ?? "",
      longDescription: item.longDescription ?? "",
      status: item.status ?? "wip",
      featured: item.featured ?? false,
      sortOrder: item.sortOrder ?? idx + 1,
      liveUrl: item.liveUrl ?? null,
      repoUrl: item.repoUrl ?? null,
      repoIsPublic: item.repoIsPublic ?? true,
      demoVideoUrl: item.demoVideoUrl ?? null,
      writeupUrl: item.writeupUrl ?? null,
      tags: item.tags ?? [],
      techStack: item.techStack ?? [],
      hackathon: item.hackathon ?? null,
      startedAt: item.startedAt ?? null,
      shippedAt: item.shippedAt ?? null,
      coverImageUrl: item.coverImageUrl ?? null,
      coverImageAlt: item.coverImageAlt ?? null,
      githubStars: null,
      githubLastPushAt: null,
      githubLanguages: null,
      githubTopics: [],
      githubEtag: null,
      githubSyncedAt: null,
      isHealthy: true,
      consecutiveFailures: 0,
      lastCheckedAt: null,
      isDraft: false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    }),
  );
}

function applyInMemoryFilters(
  items: PublicProject[],
  filters: ProjectListFilters,
): { items: PublicProject[]; total: number; page: number; limit: number } {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters.limit ?? 20));

  let filtered = items.filter((p) => (filters.includeDrafts ? true : !p.isDraft));
  if (filters.status) {
    if (filters.status === "live") {
      filtered = filtered.filter((p) => p.isLive);
    } else {
      filtered = filtered.filter((p) => p.status === filters.status);
    }
  }
  if (filters.featured !== undefined) {
    filtered = filtered.filter((p) => p.featured === filters.featured);
  }
  if (filters.hackathon) {
    const target = filters.hackathon.toLowerCase();
    filtered = filtered.filter(
      (p) => p.hackathon !== null && p.hackathon.toLowerCase() === target,
    );
  }
  if (filters.tag) {
    const target = filters.tag.toLowerCase();
    filtered = filtered.filter((p) =>
      p.tags.some((t) => t.toLowerCase() === target),
    );
  }

  const sort = filters.sort ?? "sortOrder";
  const order = filters.order ?? "asc";
  const dir = order === "desc" ? -1 : 1;

  filtered.sort((a, b) => {
    switch (sort) {
      case "title":
        return a.title.localeCompare(b.title) * dir;
      case "stars":
        return ((a.github.stars ?? 0) - (b.github.stars ?? 0)) * dir;
      case "startedAt":
        return ((a.startedAt ?? "").localeCompare(b.startedAt ?? "")) * dir;
      case "shippedAt":
        return ((a.shippedAt ?? "").localeCompare(b.shippedAt ?? "")) * dir;
      default:
        return (a.sortOrder - b.sortOrder) * dir;
    }
  });

  const total = filtered.length;
  const offset = (page - 1) * limit;
  return {
    items: filtered.slice(offset, offset + limit),
    total,
    page,
    limit,
  };
}

export async function listProjects(filters: ProjectListFilters = {}): Promise<{
  items: PublicProject[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  degraded: boolean;
}> {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(100, Math.max(1, filters.limit ?? 20));
  const offset = (page - 1) * limit;
  const cacheKey = `projects:${JSON.stringify({ ...filters, page, limit })}`;

  const { data, degraded } = await withLkgFallback(
    cacheKey,
    async () => {
      const db = getDb();
      const conditions: SQL[] = [isNull(projects.deletedAt)];

      if (!filters.includeDrafts) {
        conditions.push(eq(projects.isDraft, false));
      }
      if (filters.status) {
        if (filters.status === "live") {
          conditions.push(eq(projects.status, "live"));
          conditions.push(eq(projects.isHealthy, true));
        } else {
          conditions.push(eq(projects.status, filters.status));
        }
      }
      if (filters.featured !== undefined) {
        conditions.push(eq(projects.featured, filters.featured));
      }
      if (filters.hackathon) {
        conditions.push(
          sql`lower(${projects.hackathon}) = ${filters.hackathon.toLowerCase()}`,
        );
      }
      if (filters.tag) {
        conditions.push(sql`${filters.tag} = ANY(${projects.tags})`);
      }

      const whereClause = and(...conditions);

      const orderFn = filters.order === "desc" ? desc : asc;
      let orderByExpr;
      switch (filters.sort ?? "sortOrder") {
        case "title":
          orderByExpr = orderFn(projects.title);
          break;
        case "stars":
          orderByExpr = orderFn(projects.githubStars);
          break;
        case "startedAt":
          orderByExpr = orderFn(projects.startedAt);
          break;
        case "shippedAt":
          orderByExpr = orderFn(projects.shippedAt);
          break;
        default:
          orderByExpr = orderFn(projects.sortOrder);
          break;
      }

      const [rows, countRows] = await Promise.all([
        db
          .select()
          .from(projects)
          .where(whereClause)
          .orderBy(orderByExpr, asc(projects.id))
          .limit(limit)
          .offset(offset),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(projects)
          .where(whereClause),
      ]);

      const total = countRows[0]?.count ?? 0;
      return {
        items: rows.map(serializeProject),
        total,
      };
    },
    () => {
      const res = applyInMemoryFilters(seedProjectsFallback(), filters);
      return { items: res.items, total: res.total };
    },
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

export async function getProjectBySlug(
  slug: string,
  options: { includeDrafts?: boolean } = {},
): Promise<ProjectLookupResult> {
  const normalized = slug.trim().toLowerCase();
  const cacheKey = `project:${normalized}:${options.includeDrafts ? "drafts" : "pub"}`;

  try {
    const db = getDb();

    const [row] = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, normalized))
      .limit(1);

    if (row) {
      if (row.deletedAt !== null) {
        return { kind: "gone", reason: "Project has been removed" };
      }
      if (row.isDraft && !options.includeDrafts) {
        return { kind: "not_found" };
      }
      const serialized = serializeProject(row);
      // Update LKG snapshot via withLkgFallback helper
      await withLkgFallback(
        cacheKey,
        async () => serialized,
        () => serialized,
      );
      return { kind: "found", project: serialized, degraded: false };
    }

    const [historyRow] = await db
      .select({
        currentSlug: projects.slug,
        deletedAt: projects.deletedAt,
      })
      .from(projectSlugHistory)
      .innerJoin(projects, eq(projectSlugHistory.projectId, projects.id))
      .where(eq(projectSlugHistory.oldSlug, normalized))
      .limit(1);

    if (historyRow) {
      if (historyRow.deletedAt !== null) {
        return { kind: "gone", reason: "Project has been removed" };
      }
      return { kind: "redirect", toSlug: historyRow.currentSlug };
    }

    const [goneRow] = await db
      .select()
      .from(goneResources)
      .where(eq(goneResources.path, `/projects/${normalized}`))
      .limit(1);

    if (goneRow) {
      return { kind: "gone", reason: goneRow.reason || "Resource removed" };
    }

    return { kind: "not_found" };
  } catch {
    const fallbackList = seedProjectsFallback();
    const match = fallbackList.find((p) => p.slug === normalized);
    if (match) {
      return { kind: "found", project: match, degraded: true };
    }
    return { kind: "not_found" };
  }
}

export async function getFeaturedProjects(): Promise<{
  items: PublicProject[];
  degraded: boolean;
}> {
  const result = await listProjects({
    featured: true,
    sort: "sortOrder",
    order: "asc",
    limit: 20,
  });
  return { items: result.items, degraded: result.degraded };
}
