import crypto from "node:crypto";
import { getEnv } from "@/lib/env";

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "0.0.0.0";
}

export function hashIp(rawIp: string, salt?: string): string {
  const secret = getEnv().IP_HASH_SECRET;
  const payload = salt ? `${salt}:${rawIp}` : rawIp;
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function getHashedClientIp(headers: Headers, salt?: string): string {
  return hashIp(extractClientIp(headers), salt);
}
