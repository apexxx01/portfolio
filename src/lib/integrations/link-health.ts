import { and, eq, isNotNull, isNull } from "drizzle-orm";
import { getDb, type Database } from "@/db";
import { linkChecks, projects } from "@/db/schema";
import { revalidateProject, revalidateStatus } from "@/lib/cache/revalidate";
import { sendDowntimeAlertEmail, type EmailSender } from "@/lib/integrations/email";
import { logger } from "@/lib/logger";

export const DEFAULT_TIMEOUT_MS = 15_000;
export const RENDER_COLD_START_TIMEOUT_MS = 90_000;
export const ALERT_FAILURE_THRESHOLD = 2;

export function getTimeoutForUrl(
  url: string,
  overrides?: { defaultTimeoutMs?: number; renderTimeoutMs?: number },
): number {
  const defaultMs = overrides?.defaultTimeoutMs ?? DEFAULT_TIMEOUT_MS;
  const renderMs = overrides?.renderTimeoutMs ?? RENDER_COLD_START_TIMEOUT_MS;

  try {
    const hostname = new URL(url).hostname.toLowerCase();
    if (hostname.endsWith(".onrender.com")) {
      return renderMs;
    }
  } catch {
    // Fallback to default timeout
  }
  return defaultMs;
}

export interface ProbeResult {
  ok: boolean;
  statusCode: number | null;
  latencyMs: number;
  error: string | null;
  attempts: number;
  timeoutMsUsed: number;
}

export async function probeUrlWithRetry(
  url: string,
  options: {
    retries?: number;
    retryDelayMs?: number;
    defaultTimeoutMs?: number;
    renderTimeoutMs?: number;
    fetchImpl?: typeof fetch;
  } = {},
): Promise<ProbeResult> {
  const maxAttempts = Math.max(1, (options.retries ?? 1) + 1);
  const retryDelayMs = options.retryDelayMs ?? 1000;
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = getTimeoutForUrl(url, {
    defaultTimeoutMs: options.defaultTimeoutMs,
    renderTimeoutMs: options.renderTimeoutMs,
  });

  let lastStatus: number | null = null;
  let lastLatency = 0;
  let lastError: string | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const startedAt = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetchImpl(url, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent": "apex-portfolio-link-checker/1.0",
        },
      });
      clearTimeout(timer);
      lastLatency = Date.now() - startedAt;
      lastStatus = res.status;

      if (res.status >= 200 && res.status < 400) {
        return {
          ok: true,
          statusCode: res.status,
          latencyMs: lastLatency,
          error: null,
          attempts: attempt,
          timeoutMsUsed: timeoutMs,
        };
      }
      lastError = `HTTP ${res.status}`;
    } catch (err) {
      clearTimeout(timer);
      lastLatency = Date.now() - startedAt;
      lastStatus = null;
      lastError = err instanceof Error ? err.message : "Request failed";
    }

    if (attempt < maxAttempts && retryDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }

  return {
    ok: false,
    statusCode: lastStatus,
    latencyMs: lastLatency,
    error: lastError,
    attempts: maxAttempts,
    timeoutMsUsed: timeoutMs,
  };
}

export interface LinkCheckRunItem {
  projectId: number;
  slug: string;
  url: string;
  ok: boolean;
  statusCode: number | null;
  latencyMs: number;
  consecutiveFailures: number;
  alertSent: boolean;
}

export interface LinkCheckRunSummary {
  checked: number;
  healthy: number;
  unhealthy: number;
  alertsSent: number;
  results: LinkCheckRunItem[];
}

export async function runLinkHealthChecks(options: {
  db?: Database;
  fetchImpl?: typeof fetch;
  emailSender?: EmailSender;
  retries?: number;
  retryDelayMs?: number;
  defaultTimeoutMs?: number;
  renderTimeoutMs?: number;
} = {}): Promise<LinkCheckRunSummary> {
  const db = options.db ?? getDb();
  const rows = await db
    .select()
    .from(projects)
    .where(
      and(
        isNull(projects.deletedAt),
        eq(projects.isDraft, false),
        isNotNull(projects.liveUrl),
      ),
    );

  const summary: LinkCheckRunSummary = {
    checked: 0,
    healthy: 0,
    unhealthy: 0,
    alertsSent: 0,
    results: [],
  };

  for (const project of rows) {
    if (!project.liveUrl) continue;

    summary.checked += 1;
    const probe = await probeUrlWithRetry(project.liveUrl, {
      retries: options.retries ?? 1,
      retryDelayMs: options.retryDelayMs ?? 500,
      defaultTimeoutMs: options.defaultTimeoutMs,
      renderTimeoutMs: options.renderTimeoutMs,
      fetchImpl: options.fetchImpl,
    });

    const now = new Date();
    const nextFailures = probe.ok ? 0 : project.consecutiveFailures + 1;
    const nextHealthy = probe.ok;

    await db.insert(linkChecks).values({
      projectId: project.id,
      url: project.liveUrl,
      statusCode: probe.statusCode,
      ok: probe.ok,
      latencyMs: probe.latencyMs,
      error: probe.error,
      checkedAt: now,
    });

    await db
      .update(projects)
      .set({
        isHealthy: nextHealthy,
        consecutiveFailures: nextFailures,
        lastCheckedAt: now,
        updatedAt: now,
      })
      .where(eq(projects.id, project.id));

    let alertSent = false;
    if (!probe.ok && nextFailures === ALERT_FAILURE_THRESHOLD) {
      const emailRes = await sendDowntimeAlertEmail(
        {
          projectTitle: project.title,
          projectSlug: project.slug,
          url: project.liveUrl,
          statusCode: probe.statusCode,
          error: probe.error,
          consecutiveFailures: nextFailures,
        },
        options.emailSender,
      );
      alertSent = emailRes.sent;
      if (alertSent) {
        summary.alertsSent += 1;
      }
    }

    if (nextHealthy) {
      summary.healthy += 1;
    } else {
      summary.unhealthy += 1;
    }

    if (nextHealthy !== project.isHealthy) {
      revalidateProject(project.slug);
    }

    summary.results.push({
      projectId: project.id,
      slug: project.slug,
      url: project.liveUrl,
      ok: probe.ok,
      statusCode: probe.statusCode,
      latencyMs: probe.latencyMs,
      consecutiveFailures: nextFailures,
      alertSent,
    });
  }

  revalidateStatus();
  logger.info("link_health_run_complete", {
    checked: summary.checked,
    healthy: summary.healthy,
    unhealthy: summary.unhealthy,
    alertsSent: summary.alertsSent,
  });

  return summary;
}
