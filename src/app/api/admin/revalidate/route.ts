import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";
import {
  revalidateProfile,
  revalidateProject,
  revalidateRedirects,
  revalidateStatus,
  revalidateWriting,
} from "@/lib/cache/revalidate";
import { jsonError } from "@/lib/http/response";

export const dynamic = "force-dynamic";

const revalidateRequestSchema = z.object({
  scope: z.enum(["project", "profile", "writing", "status", "redirects", "all"]),
  slug: z.string().trim().min(1).max(120).optional(),
});

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if ("error" in auth) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Invalid JSON body");
  }

  const parsed = revalidateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid revalidation scope", parsed.error.flatten());
  }

  const tags: string[] = [];
  switch (parsed.data.scope) {
    case "project":
      tags.push(...revalidateProject(parsed.data.slug ?? "*"));
      break;
    case "profile":
      tags.push(...revalidateProfile());
      break;
    case "writing":
      tags.push(...revalidateWriting(parsed.data.slug ? [parsed.data.slug] : []));
      break;
    case "status":
      tags.push(...revalidateStatus());
      break;
    case "redirects":
      tags.push(...revalidateRedirects());
      break;
    case "all":
      tags.push(
        ...revalidateProject("*"),
        ...revalidateProfile(),
        ...revalidateWriting(),
        ...revalidateStatus(),
        ...revalidateRedirects(),
      );
      break;
  }

  await recordAuditLog({
    actor: auth.session.login,
    action: "cache.revalidate",
    entityType: "cache",
    entityId: parsed.data.scope,
    diff: { slug: parsed.data.slug ?? null, tags: Array.from(new Set(tags)) },
  });

  return NextResponse.json(
    { ok: true, revalidatedTags: Array.from(new Set(tags)) },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
