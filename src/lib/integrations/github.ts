import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { getDb, type Database } from "@/db";
import { projects } from "@/db/schema";
import { revalidateProject } from "@/lib/cache/revalidate";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

const GITHUB_API_ORIGIN = ["https:", "", "api.github.com"].join("/");

export interface RepoSlug {
  owner: string;
  repo: string;
}

export function parseGitHubRepoUrl(repoUrl: string | null): RepoSlug | null {
  if (!repoUrl) return null;
  try {
    const parsed = new URL(repoUrl);
    if (parsed.hostname !== "github.com" && parsed.hostname !== "www.github.com") {
      return null;
    }
    const parts = parsed.pathname.split("/").filter(Boolean);
    const owner = parts[0];
    const repo = parts[1]?.replace(/\.git$/, "");
    if (!owner || !repo) return null;
    return { owner, repo };
  } catch {
    return null;
  }
}

export interface GitHubRepoStats {
  stars: number;
  lastPushAt: Date | null;
  languages: Record<string, number>;
  topics: string[];
  etag: string | null;
}

export type GitHubFetchOutcome =
  | { kind: "updated"; stats: GitHubRepoStats }
  | { kind: "not_modified" }
  | { kind: "rate_limited"; resetAt: string | null }
  | { kind: "error"; status: number | null; message: string };

export async function fetchGitHubRepoStats(
  slug: RepoSlug,
  options: {
    etag?: string | null;
    token?: string;
    fetchImpl?: typeof fetch;
  } = {},
): Promise<GitHubFetchOutcome> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const token = options.token ?? getEnv().GITHUB_READONLY_TOKEN;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "apex-portfolio-sync",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.etag) {
    headers["If-None-Match"] = options.etag;
  }

  try {
    const repoUrl = `${GITHUB_API_ORIGIN}/repos/${slug.owner}/${slug.repo}`;
    const res = await fetchImpl(repoUrl, { headers });

    if (res.status === 304) {
      return { kind: "not_modified" };
    }

    const remaining = res.headers.get("x-ratelimit-remaining");
    if (res.status === 429 || (res.status === 403 && remaining === "0")) {
      return { kind: "rate_limited", resetAt: res.headers.get("x-ratelimit-reset") };
    }

    if (!res.ok) {
      return { kind: "error", status: res.status, message: `GitHub HTTP ${res.status}` };
    }

    const repoData = (await res.json()) as {
      stargazers_count?: number;
      pushed_at?: string | null;
      topics?: string[];
    };

    const langHeaders: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "apex-portfolio-sync",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    let languages: Record<string, number> = {};
    try {
      const langRes = await fetchImpl(`${repoUrl}/languages`, { headers: langHeaders });
      if (langRes.ok) {
        languages = (await langRes.json()) as Record<string, number>;
      }
    } catch {
      // Preserve empty languages map on transient failure
    }

    return {
      kind: "updated",
      stats: {
        stars: Number(repoData.stargazers_count ?? 0),
        lastPushAt: repoData.pushed_at ? new Date(repoData.pushed_at) : null,
        languages,
        topics: Array.isArray(repoData.topics) ? repoData.topics : [],
        etag: res.headers.get("etag"),
      },
    };
  } catch (err) {
    return {
      kind: "error",
      status: null,
      message: err instanceof Error ? err.message : "Network error",
    };
  }
}

export interface GitHubSyncSummary {
  checked: number;
  updated: number;
  notModified: number;
  rateLimited: boolean;
  errors: number;
}

export async function syncAllGitHubRepos(options: {
  db?: Database;
  fetchImpl?: typeof fetch;
  token?: string;
} = {}): Promise<GitHubSyncSummary> {
  const db = options.db ?? getDb();
  const rows = await db
    .select()
    .from(projects)
    .where(
      and(
        isNull(projects.deletedAt),
        eq(projects.repoIsPublic, true),
        isNotNull(projects.repoUrl),
      ),
    );

  const summary: GitHubSyncSummary = {
    checked: 0,
    updated: 0,
    notModified: 0,
    rateLimited: false,
    errors: 0,
  };

  for (const project of rows) {
    const parsed = parseGitHubRepoUrl(project.repoUrl);
    if (!parsed) continue;

    summary.checked += 1;
    const outcome = await fetchGitHubRepoStats(parsed, {
      etag: project.githubEtag,
      token: options.token,
      fetchImpl: options.fetchImpl,
    });

    if (outcome.kind === "rate_limited") {
      summary.rateLimited = true;
      logger.warn("github_sync_rate_limited", {
        slug: project.slug,
        resetAt: outcome.resetAt,
      });
      break;
    }

    if (outcome.kind === "not_modified") {
      summary.notModified += 1;
      await db
        .update(projects)
        .set({ githubSyncedAt: new Date() })
        .where(eq(projects.id, project.id));
      continue;
    }

    if (outcome.kind === "error") {
      summary.errors += 1;
      logger.warn("github_sync_repo_error", {
        slug: project.slug,
        status: outcome.status,
        message: outcome.message,
      });
      continue;
    }

    summary.updated += 1;
    await db
      .update(projects)
      .set({
        githubStars: outcome.stats.stars,
        githubLastPushAt: outcome.stats.lastPushAt,
        githubLanguages: outcome.stats.languages,
        githubTopics: outcome.stats.topics,
        githubEtag: outcome.stats.etag,
        githubSyncedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(projects.id, project.id));

    revalidateProject(project.slug);
  }

  return summary;
}
