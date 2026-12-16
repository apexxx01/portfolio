import { NextResponse, type NextRequest } from "next/server";
import { getRedirectBySlug, incrementRedirectClicks } from "@/lib/data/redirects";
import { jsonError } from "@/lib/http/response";
import { getHashedClientIp } from "@/lib/security/ip";
import { checkRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";

export async function handleVanityRedirect(
  request: NextRequest,
  slug: string,
): Promise<NextResponse> {
  const ipHash = getHashedClientIp(request.headers, "vanity");
  const rl = await checkRateLimit(ipHash, {
    bucket: "vanity-redirect",
    limit: 60,
    windowSeconds: 60,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many redirect requests" } },
      { status: 429, headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rl) } },
    );
  }

  const record = await getRedirectBySlug(slug);
  if (!record) {
    return jsonError(404, "NOT_FOUND", `Redirect /${slug} not found`);
  }

  await incrementRedirectClicks(record.slug);

  const status =
    record.statusCode === 301 ||
    record.statusCode === 302 ||
    record.statusCode === 307 ||
    record.statusCode === 308
      ? record.statusCode
      : 302;

  return NextResponse.redirect(record.targetUrl, {
    status,
    headers: {
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      ...rateLimitHeaders(rl),
    },
  });
}
