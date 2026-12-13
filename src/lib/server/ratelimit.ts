import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type RateLimitBucket = "otp-phone-10m" | "otp-ip-hour" | "calls-elder-hour" | "tts-ip-min" | "default-ip-min";

const memBuckets = new Map<string, { count: number; resetAt: number }>();

function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

function limits(): Record<
  RateLimitBucket,
  { limit: number; windowMs: number; windowLabel: "10 m" | "1 h" | "1 m" }
> {
  return {
    "otp-phone-10m": { limit: 3, windowMs: 10 * 60_000, windowLabel: "10 m" },
    "otp-ip-hour": { limit: 20, windowMs: 60 * 60_000, windowLabel: "1 h" },
    "calls-elder-hour": { limit: 5, windowMs: 60 * 60_000, windowLabel: "1 h" },
    "tts-ip-min": { limit: 60, windowMs: 60_000, windowLabel: "1 m" },
    "default-ip-min": { limit: 120, windowMs: 60_000, windowLabel: "1 m" },
  };
}

function memoryLimit(key: string, bucket: RateLimitBucket): { ok: boolean; retryAfterSec?: number } {
  const cfg = limits()[bucket];
  const now = Date.now();
  let entry = memBuckets.get(key);
  if (!entry || now >= entry.resetAt) {
    entry = { count: 0, resetAt: now + cfg.windowMs };
    memBuckets.set(key, entry);
  }
  entry.count += 1;
  if (entry.count > cfg.limit) {
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { ok: true };
}

let upstashLimiters: Partial<Record<RateLimitBucket, Ratelimit>> | null | undefined;

function upstashLimiter(bucket: RateLimitBucket): Ratelimit | null {
  if (upstashLimiters === undefined) {
    upstashLimiters = {};
    const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
    const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
    if (!url || !token) {
      upstashLimiters = null;
      return null;
    }
    const redis = new Redis({ url, token });
    const prefix = process.env.SAHARA_REDIS_PREFIX || "sahara:v1";
    const mk = (b: RateLimitBucket, requests: number, window: Parameters<typeof Ratelimit.slidingWindow>[1]) =>
      new Ratelimit({ redis, prefix: `${prefix}:rl`, limiter: Ratelimit.slidingWindow(requests, window) });

    upstashLimiters = {
      "otp-phone-10m": mk("otp-phone-10m", 3, "10 m"),
      "otp-ip-hour": mk("otp-ip-hour", 20, "1 h"),
      "calls-elder-hour": mk("calls-elder-hour", 5, "1 h"),
      "tts-ip-min": mk("tts-ip-min", 60, "1 m"),
      "default-ip-min": mk("default-ip-min", 120, "1 m"),
    };
  }
  if (!upstashLimiters) return null;
  return upstashLimiters[bucket] ?? null;
}

export async function enforceRateLimit(
  bucket: RateLimitBucket,
  id: string,
): Promise<{ ok: true } | { ok: false; retryAfterSec: number }> {
  const key = `${bucket}:${id}`;
  const limiter = upstashLimiter(bucket);
  if (limiter) {
    const res = await limiter.limit(key);
    if (!res.success) {
      const retryAfterSec = Math.max(1, Math.ceil((res.reset - Date.now()) / 1000));
      return { ok: false, retryAfterSec };
    }
    return { ok: true };
  }
  const mem = memoryLimit(key, bucket);
  if (!mem.ok) return { ok: false, retryAfterSec: mem.retryAfterSec ?? 60 };
  return { ok: true };
}

export function rateLimitResponse(retryAfterSec: number, message = "Thoda ruk kar, phir try kijiye") {
  return Response.json(
    { error: message },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } },
  );
}

export async function rateLimitRequest(
  request: Request,
  bucket: RateLimitBucket,
  id: string,
): Promise<Response | null> {
  const r = await enforceRateLimit(bucket, id);
  if (r.ok) return null;
  return rateLimitResponse(r.retryAfterSec);
}

export function requestIp(request: Request): string {
  return clientIp(request);
}

/** @internal tests */
export function resetRateLimitsForTests(): void {
  memBuckets.clear();
  upstashLimiters = undefined;
}