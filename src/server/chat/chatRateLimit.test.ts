import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

import { clientKeyFromRequest, rateLimitChat } from "./chatRateLimit";

describe("rateLimitChat", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests under the cap", () => {
    for (let i = 0; i < 24; i++) {
      expect(rateLimitChat("ip-a").ok).toBe(true);
    }
  });

  it("blocks after the cap within the window", () => {
    for (let i = 0; i < 24; i++) {
      rateLimitChat("ip-b");
    }
    const last = rateLimitChat("ip-b");
    expect(last.ok).toBe(false);
    if (!last.ok) {
      expect(last.retryAfterSec).toBeGreaterThan(0);
    }
  });

  it("resets after window elapsed", () => {
    for (let i = 0; i < 25; i++) {
      rateLimitChat("ip-c");
    }
    expect(rateLimitChat("ip-c").ok).toBe(false);
    vi.advanceTimersByTime(61_000);
    expect(rateLimitChat("ip-c").ok).toBe(true);
  });
});

describe("clientKeyFromRequest", () => {
  it("uses first x-forwarded-for entry", () => {
    const r = new Request("http://x", { headers: { "x-forwarded-for": "203.0.113.1, 10.0.0.1" } });
    expect(clientKeyFromRequest(r)).toBe("203.0.113.1");
  });

  it("falls back to unknown", () => {
    const r = new Request("http://x");
    expect(clientKeyFromRequest(r)).toBe("unknown");
  });
});
