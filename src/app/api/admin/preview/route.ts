import { draftMode } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth/session";
import { jsonError } from "@/lib/http/response";

export const dynamic = "force-dynamic";

const previewToggleSchema = z.object({
  enabled: z.boolean(),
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

  const parsed = previewToggleSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Expected { enabled: boolean }");
  }

  const draft = await draftMode();
  if (parsed.data.enabled) {
    draft.enable();
  } else {
    draft.disable();
  }

  await recordAuditLog({
    actor: auth.session.login,
    action: parsed.data.enabled ? "preview.enable" : "preview.disable",
    entityType: "draft_mode",
    entityId: "session",
  });

  return NextResponse.json(
    { ok: true, draftMode: parsed.data.enabled },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
