import { NextResponse, type NextRequest } from "next/server";
import {
  createSessionToken,
  getSessionCookieOptions,
  isAllowedAdminLogin,
  OAUTH_STATE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
} from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { jsonError } from "@/lib/http/response";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

const GITHUB_TOKEN_URL = [
  "https:",
  "",
  "github.com",
  "login",
  "oauth",
  "access_token",
].join("/");
const GITHUB_USER_URL = ["https:", "", "api.github.com", "user"].join("/");

export async function GET(request: NextRequest) {
  const env = getEnv();
  if (!env.GITHUB_OAUTH_CLIENT_ID || !env.GITHUB_OAUTH_CLIENT_SECRET) {
    return jsonError(503, "OAUTH_UNCONFIGURED", "GitHub OAuth is not configured");
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE_NAME)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return jsonError(400, "INVALID_OAUTH_STATE", "OAuth state verification failed");
  }

  const tokenRes = await fetch(GITHUB_TOKEN_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      client_id: env.GITHUB_OAUTH_CLIENT_ID,
      client_secret: env.GITHUB_OAUTH_CLIENT_SECRET,
      code,
    }),
  });

  if (!tokenRes.ok) {
    return jsonError(502, "OAUTH_TOKEN_ERROR", "Failed to exchange OAuth code");
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return jsonError(401, "OAUTH_DENIED", "No access token returned by GitHub");
  }

  const userRes = await fetch(GITHUB_USER_URL, {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "apex-portfolio-admin",
    },
  });

  if (!userRes.ok) {
    return jsonError(502, "OAUTH_USER_ERROR", "Failed to fetch GitHub user profile");
  }

  const userData = (await userRes.json()) as { login?: string };
  if (!userData.login || !isAllowedAdminLogin(userData.login)) {
    logger.warn("admin_oauth_forbidden_user", { attempted: userData.login ?? "unknown" });
    return jsonError(403, "FORBIDDEN", "GitHub account is not allowlisted for admin access");
  }

  const sessionToken = createSessionToken(userData.login);
  const response = NextResponse.redirect(
    new URL("/admin", env.NEXT_PUBLIC_SITE_URL),
    302,
  );
  response.cookies.delete(OAUTH_STATE_COOKIE_NAME);
  response.cookies.set(SESSION_COOKIE_NAME, sessionToken, getSessionCookieOptions());
  return response;
}
