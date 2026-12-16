import type { NextRequest } from "next/server";
import { getLinkHealthSummary } from "@/lib/data/status";
import { jsonCached } from "@/lib/http/response";

export const revalidate = 60;

export async function GET(request: NextRequest) {
  const { summary, degraded } = await getLinkHealthSummary();
  return jsonCached({ data: summary }, { request, maxAge: 60, swr: 120, degraded });
}
