import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { OAUTH_STATE_COOKIE_NAME } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { jsonError } from "@/lib/http/response";

export const dynamic = "force-dynamic";

const GITHUB_AUTHORIZE_URL = [
  "https:",
  "",
  "github.com",
  "login",
  "oauth",
  "authorize",
].join("/");

export function GET() {
  const env = getEnv();
  if (!env.GITHUB_OAUTH_CLIENT_ID || !env.GITHUB_OAUTH_CLIENT_SECRET) {
    return jsonError(503, "OAUTH_UNCONFIGURED", "GitHub OAuth is not configured");
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const redirectUri = `${env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/api/auth/github/callback`;

  const authorizeUrl = new URL(GITHUB_AUTHORIZE_URL);
  authorizeUrl.searchParams.set("client_id", env.GITHUB_OAUTH_CLIENT_ID);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("scope", "read:user");
  authorizeUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authorizeUrl.toString(), 302);
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return response;
}
