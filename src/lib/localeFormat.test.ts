import { describe, expect, it } from "vitest";

import { formatDurationMinutes, formatMoney } from "./localeFormat";

describe("formatDurationMinutes", () => {
  it("formats short durations", () => {
    expect(formatDurationMinutes(45, "fr")).toBe("45 min");
    expect(formatDurationMinutes(45, "en")).toBe("45 min");
  });

  it("formats hours with remainder in French", () => {
    expect(formatDurationMinutes(90, "fr")).toBe("1 h 30 min");
    expect(formatDurationMinutes(120, "fr")).toBe("2 h");
  });

  it("formats hours with remainder in English", () => {
    expect(formatDurationMinutes(90, "en")).toBe("1 h 30 min");
  });
});

describe("formatMoney", () => {
  it("formats CAD cents", () => {
    expect(formatMoney(13000, "CAD", "en")).toMatch(/130[.,]00/);
    expect(formatMoney(13000, "CAD", "fr")).toMatch(/130/);
  });
});
