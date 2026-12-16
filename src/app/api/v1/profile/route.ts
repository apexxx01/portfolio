import type { NextRequest } from "next/server";
import { getProfile } from "@/lib/data/profile";
import { jsonCached } from "@/lib/http/response";

export const revalidate = 300;

export async function GET(request: NextRequest) {
  const { profile, degraded } = await getProfile();
  return jsonCached({ data: profile }, { request, maxAge: 300, swr: 900, degraded });
}
