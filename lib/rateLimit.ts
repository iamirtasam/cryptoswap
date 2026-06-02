import { LRUCache } from "lru-cache";
import { type NextRequest } from "next/server";
import { ErrorCode } from "./errors";

// ─── Rate Limit Store ─────────────────────────────────────────────────────────
// Uses LRU cache to bound memory usage.
// Key: "<route>:<ip>", Value: array of request timestamps.

interface RateLimitEntry {
  timestamps: number[];
}

const cache = new LRUCache<string, RateLimitEntry>({
  max: 10_000, // max 10k unique IP+route combinations in memory
  ttl: 1000 * 60 * 60, // 1 hour TTL — aligned with our rate limit windows
});

// ─── Rate Limiter Factory ─────────────────────────────────────────────────────
interface RateLimitOptions {
  /** Route identifier (e.g. "verify-transaction") */
  route: string;
  /** Max requests allowed in the window */
  maxRequests: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number; // epoch ms when the oldest request falls out of window
  code?: typeof ErrorCode.RATE_LIMITED;
}

export function rateLimit(options: RateLimitOptions) {
  const { route, maxRequests, windowMs } = options;

  return function check(req: NextRequest): RateLimitResult {
    // Extract IP — Vercel/Next.js forwards via x-forwarded-for
    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() ?? "127.0.0.1";

    const key = `${route}:${ip}`;
    const now = Date.now();
    const windowStart = now - windowMs;

    // Get or create entry
    const entry = cache.get(key) ?? { timestamps: [] };

    // Drop timestamps outside the current window
    entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

    const remaining = Math.max(0, maxRequests - entry.timestamps.length - 1);

    if (entry.timestamps.length >= maxRequests) {
      const oldest = entry.timestamps[0]!;
      return {
        success: false,
        remaining: 0,
        resetAt: oldest + windowMs,
        code: ErrorCode.RATE_LIMITED,
      };
    }

    // Record this request
    entry.timestamps.push(now);
    cache.set(key, entry);

    const oldest = entry.timestamps[0]!;
    return {
      success: true,
      remaining,
      resetAt: oldest + windowMs,
    };
  };
}

// ─── Pre-configured Limiters ─────────────────────────────────────────────────
/** 10 requests per IP per hour for the verify-transaction endpoint */
export const verifyTransactionLimiter = rateLimit({
  route: "verify-transaction",
  maxRequests: 10,
  windowMs: 60 * 60 * 1000,
});

/** 30 requests per IP per hour for status checks */
export const transactionStatusLimiter = rateLimit({
  route: "transaction-status",
  maxRequests: 30,
  windowMs: 60 * 60 * 1000,
});

/** 5 login attempts per IP per 15 minutes */
export const adminLoginLimiter = rateLimit({
  route: "admin-login",
  maxRequests: 5,
  windowMs: 15 * 60 * 1000,
});
