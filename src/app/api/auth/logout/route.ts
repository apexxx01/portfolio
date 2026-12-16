import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { jsonError } from "@/lib/http/response";
import { verifyCsrfOrigin } from "@/lib/security/csrf";

export const dynamic = "force-dynamic";

export function POST(request: NextRequest) {
  if (!verifyCsrfOrigin(request)) {
    return jsonError(403, "CSRF_FORBIDDEN", "Invalid request origin");
  }

  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
