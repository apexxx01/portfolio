import { NextResponse, type NextRequest } from "next/server";
import { slugParamSchema } from "@/lib/api/schemas";
import { getProjectBySlug } from "@/lib/data/projects";
import { jsonCached, jsonError } from "@/lib/http/response";

export const revalidate = 60;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const parsed = slugParamSchema.safeParse(slug);
  if (!parsed.success) {
    return jsonError(400, "INVALID_SLUG", "Invalid project slug");
  }

  const result = await getProjectBySlug(parsed.data);

  switch (result.kind) {
    case "found":
      return jsonCached(
        { data: result.project },
        { request, maxAge: 60, swr: 300, degraded: result.degraded },
      );
    case "redirect": {
      const target = new URL(`/api/v1/projects/${result.toSlug}`, request.url);
      return NextResponse.redirect(target, 301);
    }
    case "gone":
      return jsonError(410, "GONE", result.reason);
    case "not_found":
      return jsonError(404, "NOT_FOUND", "Project not found");
  }
}
