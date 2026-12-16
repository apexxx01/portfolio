import { getEnv } from "@/lib/env";

export interface RateLimitConfig {
  bucket: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
}

interface MemoryBucket {
  timestamps: number[];
}

const memoryStore = new Map<string, MemoryBucket>();

export function clearRateLimitStore(): void {
  memoryStore.clear();
}

function checkMemoryRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const windowMs = config.windowSeconds * 1000;
  const cutoff = now - windowMs;

  const existing = memoryStore.get(key) ?? { timestamps: [] };
  existing.timestamps = existing.timestamps.filter((t) => t > cutoff);

  if (existing.timestamps.length >= config.limit) {
    const oldest = existing.timestamps[0] ?? now;
    const resetAt = oldest + windowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((resetAt - now) / 1000));
    memoryStore.set(key, existing);
    return {
      allowed: false,
      limit: config.limit,
      remaining: 0,
      resetAt,
      retryAfterSeconds,
    };
  }

  existing.timestamps.push(now);
  memoryStore.set(key, existing);

  return {
    allowed: true,
    limit: config.limit,
    remaining: Math.max(0, config.limit - existing.timestamps.length),
    resetAt: now + windowMs,
    retryAfterSeconds: 0,
  };
}

async function checkUpstashRateLimit(
  key: string,
  config: RateLimitConfig,
  url: string,
  token: string,
): Promise<RateLimitResult | null> {
  try {
    const redisKey = `rl:${config.bucket}:${key}`;
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        ["EXPIRE", redisKey, config.windowSeconds, "NX"],
        ["TTL", redisKey],
      ]),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result: number }>;
    const count = Number(data[0]?.result ?? 1);
    const ttl = Math.max(1, Number(data[2]?.result ?? config.windowSeconds));
    const resetAt = Date.now() + ttl * 1000;

    return {
      allowed: count <= config.limit,
      limit: config.limit,
      remaining: Math.max(0, config.limit - count),
      resetAt,
      retryAfterSeconds: count <= config.limit ? 0 : ttl,
    };
  } catch {
    return null;
  }
}

export async function checkRateLimit(
  identifier: string,
  config: RateLimitConfig,
): Promise<RateLimitResult> {
  const env = getEnv();
  const compositeKey = `${config.bucket}:${identifier}`;

  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    const distributed = await checkUpstashRateLimit(
      identifier,
      config,
      env.UPSTASH_REDIS_REST_URL,
      env.UPSTASH_REDIS_REST_TOKEN,
    );
    if (distributed) {
      return distributed;
    }
  }

  return checkMemoryRateLimit(compositeKey, config);
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const headers: Record<string, string> = {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.floor(result.resetAt / 1000)),
  };
  if (!result.allowed) {
    headers["Retry-After"] = String(result.retryAfterSeconds);
  }
  return headers;
}
