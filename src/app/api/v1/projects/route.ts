import type { NextRequest } from "next/server";
import { projectsQuerySchema } from "@/lib/api/schemas";
import { listProjects } from "@/lib/data/projects";
import { jsonCached, jsonError } from "@/lib/http/response";

export const revalidate = 60;

export async function GET(request: NextRequest) {
  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = projectsQuerySchema.safeParse(rawParams);

  if (!parsed.success) {
    return jsonError(400, "INVALID_QUERY", "Invalid query parameters", parsed.error.flatten());
  }

  const result = await listProjects(parsed.data);

  return jsonCached(
    {
      data: result.items,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    },
    {
      request,
      maxAge: 60,
      swr: 300,
      degraded: result.degraded,
    },
  );
}
