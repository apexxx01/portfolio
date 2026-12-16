import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db";
import { clickEvents } from "@/db/schema";
import { slugParamSchema } from "@/lib/api/schemas";
import { getProjectBySlug } from "@/lib/data/projects";
import { jsonError } from "@/lib/http/response";
import { logger } from "@/lib/logger";
import { getHashedClientIp } from "@/lib/security/ip";
import { checkRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const parsed = slugParamSchema.safeParse(slug);
  if (!parsed.success) {
    return jsonError(400, "INVALID_SLUG", "Invalid project slug");
  }

  const ipHash = getHashedClientIp(request.headers, "go");
  const rateLimit = await checkRateLimit(ipHash, {
    bucket: "go-redirect",
    limit: 60,
    windowSeconds: 60,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many redirect requests" } },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          ...rateLimitHeaders(rateLimit),
        },
      },
    );
  }

  const lookup = await getProjectBySlug(parsed.data);

  if (lookup.kind === "redirect") {
    return NextResponse.redirect(new URL(`/go/${lookup.toSlug}`, request.url), {
      status: 301,
      headers: rateLimitHeaders(rateLimit),
    });
  }
  if (lookup.kind === "gone") {
    return jsonError(410, "GONE", lookup.reason);
  }
  if (lookup.kind === "not_found" || !lookup.project.liveUrl) {
    return jsonError(404, "NOT_FOUND", "Live URL not found for project");
  }

  const targetUrl = lookup.project.liveUrl;

  try {
    const db = getDb();
    await db.insert(clickEvents).values({
      slug: lookup.project.slug,
      targetUrl,
      ipHash,
      referrer: request.headers.get("referer")?.slice(0, 500) ?? null,
      userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
    });
  } catch (err) {
    logger.warn("click_event_insert_failed", { slug: lookup.project.slug, err });
  }

  return NextResponse.redirect(targetUrl, {
    status: 302,
    headers: {
      "Cache-Control": "no-store",
      ...rateLimitHeaders(rateLimit),
    },
  });
}
