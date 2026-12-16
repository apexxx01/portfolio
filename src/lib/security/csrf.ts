import type { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export function verifyCsrfOrigin(request: NextRequest | Request): boolean {
  if (SAFE_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const allowedOrigin = new URL(getEnv().NEXT_PUBLIC_SITE_URL).origin;
  const requestOrigin = new URL(request.url).origin;

  const validOrigins = new Set([allowedOrigin, requestOrigin]);

  if (origin) {
    return validOrigins.has(origin);
  }

  if (referer) {
    try {
      return validOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  // Reject state-changing browser/cross-origin requests missing both Origin and Referer
  return false;
}
