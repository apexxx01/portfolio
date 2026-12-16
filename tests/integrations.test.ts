import { beforeEach, describe, expect, it, vi } from "vitest";
import { computeEffectiveStatus } from "@/lib/data/projects";
import { resetEnvCache } from "@/lib/env";
import { fetchGitHubRepoStats, parseGitHubRepoUrl } from "@/lib/integrations/github";
import {
  DEFAULT_TIMEOUT_MS,
  getTimeoutForUrl,
  probeUrlWithRetry,
  RENDER_COLD_START_TIMEOUT_MS,
} from "@/lib/integrations/link-health";

beforeEach(() => {
  process.env.SKIP_ENV_VALIDATION = "1";
  resetEnvCache();
});

describe("link health checker", () => {
  it("uses 90s cold start timeout for Render free tier URLs and 15s default otherwise", () => {
    expect(getTimeoutForUrl("https://chaperone-ku2k.onrender.com")).toBe(
      RENDER_COLD_START_TIMEOUT_MS,
    );
    expect(getTimeoutForUrl("https://chaperone-ku2k.onrender.com")).toBe(90_000);
    expect(getTimeoutForUrl("https://oneof-app.vercel.app")).toBe(DEFAULT_TIMEOUT_MS);
  });

  it("retries transient failure before marking down", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("Service Unavailable", { status: 503 }))
      .mockResolvedValueOnce(new Response("OK", { status: 200 }));

    const result = await probeUrlWithRetry("https://oneof-app.vercel.app", {
      retries: 1,
      retryDelayMs: 0,
      fetchImpl: fetchMock,
    });

    expect(result.ok).toBe(true);
    expect(result.statusCode).toBe(200);
    expect(result.attempts).toBe(2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("marks down after all retries fail and demotes effective status from live to degraded", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValue(new Error("ECONNREFUSED"));

    const result = await probeUrlWithRetry("https://chaperone-ku2k.onrender.com", {
      retries: 1,
      retryDelayMs: 0,
      fetchImpl: fetchMock,
    });

    expect(result.ok).toBe(false);
    expect(result.attempts).toBe(2);
    expect(result.timeoutMsUsed).toBe(90_000);
    expect(computeEffectiveStatus("live", result.ok)).toBe("degraded");
    expect(computeEffectiveStatus("live", true)).toBe("live");
  });
});

describe("GitHub sync integration", () => {
  it("parses valid GitHub repo URLs", () => {
    const sampleRepo = ["https:", "", "github.com", "apexxx01", "oneof"].join("/");
    expect(parseGitHubRepoUrl(sampleRepo)).toEqual({
      owner: "apexxx01",
      repo: "oneof",
    });
    expect(parseGitHubRepoUrl("https://example.com/foo/bar")).toBeNull();
  });

  it("handles 304 Not Modified with ETag caching", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 304 }));

    const outcome = await fetchGitHubRepoStats(
      { owner: "apexxx01", repo: "oneof" },
      { etag: 'W/"abc"', fetchImpl: fetchMock },
    );

    expect(outcome.kind).toBe("not_modified");
    const headers = fetchMock.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers["If-None-Match"]).toBe('W/"abc"');
  });

  it("degrades gracefully on GitHub rate limits", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
      new Response("rate limit exceeded", {
        status: 403,
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": "1893456000",
        },
      }),
    );

    const outcome = await fetchGitHubRepoStats(
      { owner: "apexxx01", repo: "oneof" },
      { fetchImpl: fetchMock },
    );

    expect(outcome).toEqual({ kind: "rate_limited", resetAt: "1893456000" });
  });

  it("extracts stars, last push, languages, topics, and ETag on 200", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            stargazers_count: 42,
            pushed_at: "2026-12-01T10:00:00Z",
            topics: ["nextjs", "drizzle"],
          }),
          { status: 200, headers: { etag: 'W/"new-etag"' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ TypeScript: 9800, SQL: 200 }), { status: 200 }),
      );

    const outcome = await fetchGitHubRepoStats(
      { owner: "apexxx01", repo: "oneof" },
      { fetchImpl: fetchMock },
    );

    expect(outcome.kind).toBe("updated");
    if (outcome.kind === "updated") {
      expect(outcome.stats.stars).toBe(42);
      expect(outcome.stats.languages).toEqual({ TypeScript: 9800, SQL: 200 });
      expect(outcome.stats.topics).toEqual(["nextjs", "drizzle"]);
      expect(outcome.stats.etag).toBe('W/"new-etag"');
    }
  });
});
