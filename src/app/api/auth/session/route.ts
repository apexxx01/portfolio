import { NextResponse, type NextRequest } from "next/server";
import { getAdminSessionFromRequest } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const session = getAdminSessionFromRequest(request);
  return NextResponse.json(
    {
      authenticated: session !== null,
      login: session?.login ?? null,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
