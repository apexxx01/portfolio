import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { webmentions } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { jsonError } from "@/lib/http/response";
import { getHashedClientIp } from "@/lib/security/ip";
import { checkRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

const webmentionSchema = z.object({
  source: z.string().url(),
  target: z.string().url(),
});

export async function POST(request: NextRequest) {
  if (!getEnv().ENABLE_WEBMENTIONS) {
    return jsonError(404, "FEATURE_DISABLED", "Webmentions endpoint is disabled");
  }

  const ipHash = getHashedClientIp(request.headers, "webmention");
  const rl = await checkRateLimit(ipHash, {
    bucket: "webmentions",
    limit: 20,
    windowSeconds: 600,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many webmentions" } },
      { status: 429, headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rl) } },
    );
  }

  const contentType = request.headers.get("content-type") ?? "";
  let raw: Record<string, unknown> | null = null;
  if (contentType.includes("application/json")) {
    raw = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  } else {
    const form = await request.formData().catch(() => null);
    raw = form ? Object.fromEntries(form.entries()) : null;
  }

  const parsed = webmentionSchema.safeParse(raw);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid webmention payload", parsed.error.flatten());
  }

  const siteOrigin = new URL(getEnv().NEXT_PUBLIC_SITE_URL).origin;
  const targetOrigin = new URL(parsed.data.target).origin;
  if (targetOrigin !== siteOrigin) {
    return jsonError(400, "INVALID_TARGET", "Target URL must belong to this site");
  }

  const db = getDb();
  await db.insert(webmentions).values({
    sourceUrl: parsed.data.source,
    targetUrl: parsed.data.target,
    verified: false,
  });

  return NextResponse.json(
    { ok: true, status: "queued" },
    { status: 202, headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rl) } },
  );
}
