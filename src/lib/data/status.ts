import { and, asc, desc, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { linkChecks, projects } from "@/db/schema";
import { SEED_PROJECTS } from "@/db/seed-data";
import { withLkgFallback } from "@/lib/cache/lkg";

export interface ProjectHealthSummaryItem {
  slug: string;
  title: string;
  url: string;
  isHealthy: boolean;
  consecutiveFailures: number;
  lastStatusCode: number | null;
  lastLatencyMs: number | null;
  lastCheckedAt: string | null;
}

export interface LinkHealthSummary {
  overall: "operational" | "degraded" | "outage";
  totalMonitored: number;
  healthyCount: number;
  unhealthyCount: number;
  checkedAt: string | null;
  projects: ProjectHealthSummaryItem[];
}

export async function getLinkHealthSummary(): Promise<{
  summary: LinkHealthSummary;
  degraded: boolean;
}> {
  const { data, degraded } = await withLkgFallback<LinkHealthSummary>(
    "status:link-health",
    async () => {
      const db = getDb();

      // Single query for monitored projects + single DISTINCT ON query for latest check per project (zero N+1).
      const [monitoredProjects, latestChecks] = await Promise.all([
        db
          .select({
            id: projects.id,
            slug: projects.slug,
            title: projects.title,
            liveUrl: projects.liveUrl,
            isHealthy: projects.isHealthy,
            consecutiveFailures: projects.consecutiveFailures,
            lastCheckedAt: projects.lastCheckedAt,
          })
          .from(projects)
          .where(
            and(
              isNull(projects.deletedAt),
              eq(projects.isDraft, false),
              isNotNull(projects.liveUrl),
            ),
          )
          .orderBy(asc(projects.sortOrder), asc(projects.id)),
        db
          .selectDistinctOn([linkChecks.projectId], {
            projectId: linkChecks.projectId,
            statusCode: linkChecks.statusCode,
            latencyMs: linkChecks.latencyMs,
            checkedAt: linkChecks.checkedAt,
          })
          .from(linkChecks)
          .orderBy(linkChecks.projectId, desc(linkChecks.checkedAt), sql`${linkChecks.id} desc`),
      ]);

      const checkMap = new Map(latestChecks.map((c) => [c.projectId, c]));

      const items: ProjectHealthSummaryItem[] = monitoredProjects
        .filter((p): p is typeof p & { liveUrl: string } => Boolean(p.liveUrl))
        .map((p) => {
          const check = checkMap.get(p.id);
          return {
            slug: p.slug,
            title: p.title,
            url: p.liveUrl,
            isHealthy: p.isHealthy,
            consecutiveFailures: p.consecutiveFailures,
            lastStatusCode: check?.statusCode ?? null,
            lastLatencyMs: check?.latencyMs ?? null,
            lastCheckedAt: (check?.checkedAt ?? p.lastCheckedAt)?.toISOString() ?? null,
          };
        });

      const healthyCount = items.filter((i) => i.isHealthy).length;
      const unhealthyCount = items.length - healthyCount;
      const overall: LinkHealthSummary["overall"] =
        unhealthyCount === 0
          ? "operational"
          : healthyCount === 0 && items.length > 0
            ? "outage"
            : "degraded";

      const latestTimestamp = items
        .map((i) => i.lastCheckedAt)
        .filter((t): t is string => t !== null)
        .sort()
        .at(-1) ?? null;

      return {
        overall,
        totalMonitored: items.length,
        healthyCount,
        unhealthyCount,
        checkedAt: latestTimestamp,
        projects: items,
      };
    },
    () => {
      const items: ProjectHealthSummaryItem[] = SEED_PROJECTS.filter(
        (p): p is typeof p & { liveUrl: string } => Boolean(p.liveUrl),
      ).map((p) => ({
        slug: p.slug,
        title: p.title,
        url: p.liveUrl,
        isHealthy: true,
        consecutiveFailures: 0,
        lastStatusCode: null,
        lastLatencyMs: null,
        lastCheckedAt: null,
      }));
      return {
        overall: "operational",
        totalMonitored: items.length,
        healthyCount: items.length,
        unhealthyCount: 0,
        checkedAt: null,
        projects: items,
      };
    },
  );

  return { summary: data, degraded };
}
