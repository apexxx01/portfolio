import type { NextRequest } from "next/server";
import { writingQuerySchema } from "@/lib/api/schemas";
import { listWriting } from "@/lib/data/writing";
import { jsonCached, jsonError } from "@/lib/http/response";

export const revalidate = 300;

export async function GET(request: NextRequest) {
  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = writingQuerySchema.safeParse(rawParams);

  if (!parsed.success) {
    return jsonError(400, "INVALID_QUERY", "Invalid query parameters", parsed.error.flatten());
  }

  const result = await listWriting(parsed.data);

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
    { request, maxAge: 300, swr: 900, degraded: result.degraded },
  );
}
