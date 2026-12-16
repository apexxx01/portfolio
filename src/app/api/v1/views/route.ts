import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { pageViews } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { jsonError } from "@/lib/http/response";
import { getHashedClientIp } from "@/lib/security/ip";
import { checkRateLimit, rateLimitHeaders } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

const viewSchema = z.object({
  path: z
    .string()
    .trim()
    .min(1)
    .max(256)
    .refine((v) => v.startsWith("/"), "Path must start with /"),
});

export async function POST(request: NextRequest) {
  if (!getEnv().ENABLE_VIEWS_BEACON) {
    return jsonError(404, "FEATURE_DISABLED", "Views beacon is disabled");
  }

  const ipHash = getHashedClientIp(request.headers, "views");
  const rl = await checkRateLimit(ipHash, {
    bucket: "views-beacon",
    limit: 120,
    windowSeconds: 60,
  });

  if (!rl.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many view beacons" } },
      { status: 429, headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rl) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Invalid JSON body");
  }

  const parsed = viewSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid view payload", parsed.error.flatten());
  }

  const db = getDb();
  await db.insert(pageViews).values({
    path: parsed.data.path,
    ipHash,
  });

  return NextResponse.json(
    { ok: true },
    { status: 202, headers: { "Cache-Control": "no-store", ...rateLimitHeaders(rl) } },
  );
}
