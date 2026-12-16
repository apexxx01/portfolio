import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getEnv } from "@/lib/env";

export interface CachedJsonOptions {
  status?: number;
  maxAge?: number;
  swr?: number;
  request?: NextRequest | Request;
  degraded?: boolean;
  extraHeaders?: Record<string, string>;
}

export function computeWeakEtag(payload: string): string {
  const digest = crypto.createHash("sha256").update(payload).digest("base64url").slice(0, 22);
  return `W/"${digest}"`;
}

export function jsonCached<T>(data: T, options: CachedJsonOptions = {}): NextResponse {
  const {
    status = 200,
    maxAge = 60,
    swr = 300,
    request,
    degraded = false,
    extraHeaders = {},
  } = options;

  const body = JSON.stringify(data);
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": degraded
      ? "public, max-age=15, stale-while-revalidate=60"
      : `public, s-maxage=${maxAge}, stale-while-revalidate=${swr}`,
    ...extraHeaders,
  });

  if (degraded) {
    headers.set("X-Data-Degraded", "true");
  }

  if (getEnv().ENABLE_ETAG_API && status === 200) {
    const etag = computeWeakEtag(body);
    headers.set("ETag", etag);
    const ifNoneMatch = request?.headers.get("if-none-match");
    if (ifNoneMatch && ifNoneMatch === etag) {
      return new NextResponse(null, { status: 304, headers });
    }
  }

  return new NextResponse(body, { status, headers });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
): NextResponse {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
