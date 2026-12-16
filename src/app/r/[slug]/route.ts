import type { NextRequest } from "next/server";
import { slugParamSchema } from "@/lib/api/schemas";
import { jsonError } from "@/lib/http/response";
import { handleVanityRedirect } from "@/lib/http/vanity-redirect";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const parsed = slugParamSchema.safeParse(slug);
  if (!parsed.success) {
    return jsonError(400, "INVALID_SLUG", "Invalid redirect slug");
  }
  return handleVanityRedirect(request, parsed.data);
}
