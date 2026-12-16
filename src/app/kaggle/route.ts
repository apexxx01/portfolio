import type { NextRequest } from "next/server";
import { handleVanityRedirect } from "@/lib/http/vanity-redirect";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  return handleVanityRedirect(request, "kaggle");
}
