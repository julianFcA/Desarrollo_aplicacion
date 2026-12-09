import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  formatRequestDate,
  formatRequestDateTime,
  formatRequestPrice,
  formatRequestTime,
  toRequestISODate,
  toScheduledAtISO,
} from "@/lib/request-service";

describe("request-service formatting helpers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 9, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("formats valid dates deterministically and rejects invalid calendar dates", () => {
    expect(formatRequestDate("2026-11-12")).toBe("Jue, 12 nov 2026");
    expect(formatRequestDate("2026-02-31")).toBeNull();
    expect(formatRequestDate("2026-13-01")).toBeNull();
    expect(formatRequestDate("2026-00-01")).toBeNull();
    expect(formatRequestDate("2026-11-00")).toBeNull();
    expect(formatRequestDate("2026-11-32")).toBeNull();
    expect(formatRequestDate("2026-2")).toBeNull();
    expect(formatRequestDate("2026-a1-01")).toBeNull();
  });

  it("validates and formats clock times", () => {
    expect(formatRequestTime("00:00")).toBe("00:00");
    expect(formatRequestTime("23:59")).toBe("23:59");
    expect(formatRequestTime("24:00")).toBeNull();
    expect(formatRequestTime("12:60")).toBeNull();
    expect(formatRequestTime("9:30")).toBeNull();
    expect(formatRequestTime("")).toBeNull();
  });

  it("combines date and time only when both values are valid", () => {
    expect(formatRequestDateTime("2026-11-12", "10:00")).toBe(
      "Jue, 12 nov 2026 · 10:00"
    );
    expect(formatRequestDateTime("bad", "10:00")).toBeNull();
    expect(formatRequestDateTime("2026-11-12", "25:00")).toBeNull();
    expect(toScheduledAtISO("2026-11-12", "10:00")).toMatch(
      /^2026-11-12T/
    );
    expect(toScheduledAtISO("bad", "10:00")).toBeNull();
    expect(toScheduledAtISO("2026-11-12", "25:00")).toBeNull();
  });

  it("returns null when a locally valid date/time exceeds JavaScript's Date range", () => {
    expect(toScheduledAtISO("275760-09-12", "23:59")).toBeNull();
  });

  it("formats local ISO dates and prices", () => {
    expect(toRequestISODate(new Date(2026, 0, 5, 12))).toBe("2026-01-05");
    expect(formatRequestPrice(49999.7)).toBe("$50.000");
    expect(formatRequestPrice(-1250)).toBe("$-1.250");
  });
});
