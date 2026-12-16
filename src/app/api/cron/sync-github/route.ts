import { NextResponse, type NextRequest } from "next/server";
import { jsonError } from "@/lib/http/response";
import { syncAllGitHubRepos } from "@/lib/integrations/github";
import { verifyCronAuth } from "@/lib/security/cron-auth";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function handle(request: NextRequest) {
  if (!verifyCronAuth(request.headers)) {
    return jsonError(401, "UNAUTHORIZED", "Invalid cron credentials");
  }

  const summary = await syncAllGitHubRepos();
  return NextResponse.json(
    { ok: true, data: summary },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = handle;
export const POST = handle;
