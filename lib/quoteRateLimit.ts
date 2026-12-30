import crypto from "node:crypto";

export const RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const RATE_MAX_REQUESTS = 5;
export const RATE_COOKIE_NAME = "sc_qrl";
const MAX_BUCKETS = 1000;

interface RateBucket {
  count: number;
  resetAt: number;
}

const memoryBuckets = new Map<string, RateBucket>();

function getSigningSecret(): string {
  return (
    process.env.QUOTE_RATE_LIMIT_SECRET?.trim() ||
    process.env.RESEND_API_KEY?.trim() ||
    "stampcraft-local-rate-limit-fallback"
  );
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function encodeRateLimitCookie(bucket: RateBucket): string {
  const payload = Buffer.from(
    JSON.stringify({ c: bucket.count, r: bucket.resetAt }),
    "utf8"
  ).toString("base64url");
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function decodeRateLimitCookie(
  rawValue: string | undefined | null,
  now = Date.now()
): RateBucket | null {
  if (!rawValue) return null;
  const parts = rawValue.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = signPayload(payloadB64);
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { c?: unknown; r?: unknown };
    if (
      typeof parsed.c !== "number" ||
      typeof parsed.r !== "number" ||
      !Number.isInteger(parsed.c) ||
      parsed.c < 0 ||
      parsed.r <= now
    ) {
      return null;
    }
    return { count: parsed.c, resetAt: parsed.r };
  } catch {
    return null;
  }
}

export function parseCookieHeader(
  cookieHeader: string | null,
  name: string
): string | undefined {
  if (!cookieHeader) return undefined;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return pair.slice(idx + 1).trim();
    }
  }
  return undefined;
}

function pruneMemoryBuckets(now: number): void {
  if (memoryBuckets.size <= MAX_BUCKETS) return;
  for (const [key, bucket] of memoryBuckets.entries()) {
    if (now >= bucket.resetAt) memoryBuckets.delete(key);
  }
  if (memoryBuckets.size > MAX_BUCKETS) {
    const firstKey = memoryBuckets.keys().next().value;
    if (firstKey !== undefined) memoryBuckets.delete(firstKey);
  }
}

export interface RateLimitCheckResult {
  allowed: boolean;
  retryAfterSec: number;
  remaining: number;
  nextCookieValue: string;
  source: "memory" | "cookie" | "both";
}

/**
 * Dual-layer zero-cost rate limiter:
 * 1) Per-instance in-memory IP bucket (fast guard for cookieless callers)
 * 2) Stateless HMAC-signed HttpOnly cookie window (survives Vercel cold starts & multi-instance routing)
 *
 * Pair with Vercel's free Edge Firewall (WAF) rate-limit rule on POST /api/quote
 * for cross-instance enforcement against cookieless bots at the Edge.
 */
export function checkAndConsumeQuoteRateLimit(options: {
  ip: string;
  cookieHeader: string | null;
  now?: number;
  maxRequests?: number;
  windowMs?: number;
}): RateLimitCheckResult {
  const now = options.now ?? Date.now();
  const maxRequests = options.maxRequests ?? RATE_MAX_REQUESTS;
  const windowMs = options.windowMs ?? RATE_WINDOW_MS;

  pruneMemoryBuckets(now);

  const rawCookie = parseCookieHeader(options.cookieHeader, RATE_COOKIE_NAME);
  const cookieBucket = decodeRateLimitCookie(rawCookie, now);

  const existingMem = memoryBuckets.get(options.ip);
  const memBucket = existingMem && now < existingMem.resetAt ? existingMem : null;

  const effectiveCount = Math.max(memBucket?.count ?? 0, cookieBucket?.count ?? 0);
  const effectiveResetAt = Math.max(
    memBucket?.resetAt ?? 0,
    cookieBucket?.resetAt ?? 0,
    now + windowMs
  );

  // If either memory or verified cookie already reached the limit, block cleanly
  if (effectiveCount >= maxRequests) {
    const resetAt = Math.min(
      memBucket?.resetAt ?? Number.MAX_SAFE_INTEGER,
      cookieBucket?.resetAt ?? Number.MAX_SAFE_INTEGER
    );
    const boundedResetAt =
      Number.isFinite(resetAt) && resetAt > now ? resetAt : now + windowMs;
    const retryAfterSec = Math.max(1, Math.ceil((boundedResetAt - now) / 1000));
    return {
      allowed: false,
      retryAfterSec,
      remaining: 0,
      nextCookieValue: encodeRateLimitCookie({
        count: effectiveCount,
        resetAt: boundedResetAt,
      }),
      source: memBucket && cookieBucket ? "both" : cookieBucket ? "cookie" : "memory",
    };
  }

  const nextResetAt =
    memBucket?.resetAt ?? cookieBucket?.resetAt ?? now + windowMs;
  const nextBucket: RateBucket = {
    count: effectiveCount + 1,
    resetAt: Math.min(nextResetAt, effectiveResetAt),
  };

  memoryBuckets.set(options.ip, nextBucket);

  return {
    allowed: true,
    retryAfterSec: 0,
    remaining: Math.max(0, maxRequests - nextBucket.count),
    nextCookieValue: encodeRateLimitCookie(nextBucket),
    source: memBucket && cookieBucket ? "both" : cookieBucket ? "cookie" : "memory",
  };
}

export function resetQuoteRateLimitForTest(): void {
  memoryBuckets.clear();
}
