type Entry = { windowStartMs: number; count: number };

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 24;

const buckets = new Map<string, Entry>();

export function rateLimitChat(clientKey: string): { ok: true } | { ok: false; retryAfterSec: number } {
  const now = Date.now();
  let e = buckets.get(clientKey);
  if (!e || now - e.windowStartMs >= WINDOW_MS) {
    e = { windowStartMs: now, count: 0 };
    buckets.set(clientKey, e);
  }
  e.count += 1;
  if (e.count > MAX_PER_WINDOW) {
    const retryAfterSec = Math.ceil((WINDOW_MS - (now - e.windowStartMs)) / 1000);
    return { ok: false, retryAfterSec: Math.max(1, retryAfterSec) };
  }
  return { ok: true };
}

export function clientKeyFromRequest(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    return fwd.split(",")[0]!.trim() || "unknown";
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "unknown";
}
