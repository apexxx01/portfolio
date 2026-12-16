import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { getEnv } from "@/lib/env";
import { jsonError } from "@/lib/http/response";
import { verifyCsrfOrigin } from "@/lib/security/csrf";
import { getHashedClientIp } from "@/lib/security/ip";
import { checkRateLimit } from "@/lib/security/rate-limit";

export const SESSION_COOKIE_NAME = "pf_admin_session";
export const OAUTH_STATE_COOKIE_NAME = "pf_oauth_state";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export interface AdminSession {
  login: string;
  iat: number;
  exp: number;
}

export function isAllowedAdminLogin(login: string): boolean {
  return login.trim().toLowerCase() === getEnv().ADMIN_GITHUB_LOGIN.trim().toLowerCase();
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac("sha256", getEnv().SESSION_SECRET)
    .update(encodedPayload)
    .digest("base64url");
}

export function createSessionToken(login: string): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: AdminSession = {
    login,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): AdminSession | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded);
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  const providedBuf = Buffer.from(providedSig, "utf8");
  if (expectedBuf.length !== providedBuf.length) return null;
  if (!crypto.timingSafeEqual(expectedBuf, providedBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as AdminSession;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.login || typeof parsed.exp !== "number" || parsed.exp <= now) {
      return null;
    }
    if (!isAllowedAdminLogin(parsed.login)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function getAdminSessionFromRequest(request: NextRequest): AdminSession | null {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function requireAdminApi(
  request: NextRequest,
): Promise<{ session: AdminSession } | { error: Response }> {
  if (!verifyCsrfOrigin(request)) {
    return { error: jsonError(403, "CSRF_FORBIDDEN", "Invalid request origin") };
  }

  const session = getAdminSessionFromRequest(request);
  if (!session) {
    return { error: jsonError(401, "UNAUTHORIZED", "Admin authentication required") };
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    const ipHash = getHashedClientIp(request.headers, "admin");
    const rl = await checkRateLimit(ipHash, {
      bucket: "admin-write",
      limit: 60,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return { error: jsonError(429, "RATE_LIMITED", "Too many admin write requests") };
    }
  }

  return { session };
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: getEnv().NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}
