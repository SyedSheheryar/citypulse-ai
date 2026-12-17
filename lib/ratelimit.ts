/** Basic in-memory rate limiting for public endpoints (security quick win).
 *
 *  Fixed-window counters keyed by route + client IP. Limits are deliberately
 *  generous so judges/demo users are never blocked in normal use; they only
 *  blunt scripted abuse (credential stuffing, report spam, tracking-code
 *  enumeration). In-memory means per-server-instance on Vercel — a first line
 *  of defence, not a distributed limiter; documented honestly as such. */

interface Bucket { count: number; resetAt: number }
const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function rateLimit(key: string, limit: number, windowMs: number,
  now: number = Date.now()): RateLimitResult {
  const b = buckets.get(key);
  if (!b || now >= b.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }
  if (b.count >= limit) {
    return { allowed: false, remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) };
  }
  b.count++;
  return { allowed: true, remaining: limit - b.count, retryAfterSeconds: 0 };
}

/** Test helper / memory hygiene. */
export function resetRateLimits() { buckets.clear(); }

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim() || "unknown";
  return req.headers.get("x-real-ip") || "local";
}

/** Generous per-IP limits: normal demo/judge use stays far below these. */
export const RATE_LIMITS = {
  login: { limit: 30, windowMs: 10 * 60_000 },        // 30 logins / 10 min / IP
  report: { limit: 60, windowMs: 60 * 60_000 },       // 60 reports / hour / IP
  track: { limit: 240, windowMs: 60_000 },            // 240 lookups / min / IP
} as const;

export function checkRateLimit(req: Request, route: keyof typeof RATE_LIMITS): RateLimitResult {
  const cfg = RATE_LIMITS[route];
  return rateLimit(`${route}:${clientIp(req)}`, cfg.limit, cfg.windowMs);
}

export function rateLimitResponse(r: RateLimitResult) {
  return {
    error: "Too many requests — please wait a moment and try again.",
    retryAfterSeconds: r.retryAfterSeconds,
  };
}
