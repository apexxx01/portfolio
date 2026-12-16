import type { NextRequest } from "next/server";
import { buildOpenApiSpec } from "@/lib/api/openapi";
import { jsonCached } from "@/lib/http/response";

export const revalidate = 3600;

export async function GET(request: NextRequest) {
  return jsonCached(buildOpenApiSpec(), { request, maxAge: 3600, swr: 86400 });
}
