import { describe, expect, it } from "vitest";

import {
  addMonths,
  currentMonth,
  formatDate,
  formatMonth,
  formatMonthShort,
  nextMonthToPay,
  today,
} from "./months";

describe("addMonths", () => {
  it("moves forward within a year", () => {
    expect(addMonths("2026-03-01", 2)).toBe("2026-05-01");
  });

  it("crosses into the next year", () => {
    expect(addMonths("2026-11-01", 3)).toBe("2027-02-01");
  });

  it("moves backwards across a year", () => {
    expect(addMonths("2026-01-01", -1)).toBe("2025-12-01");
  });

  it("rejects values that are not ISO dates", () => {
    expect(() => addMonths("03/2026", 1)).toThrow(/ISO date/);
  });
});

describe("currentMonth and today", () => {
  it("use Portuguese time, which is already the next day at 23:30 UTC in summer", () => {
    const summerNight = new Date("2026-06-30T23:30:00Z");
    expect(currentMonth(summerNight)).toBe("2026-07-01");
    expect(today(summerNight)).toBe("2026-07-01");
  });
});

describe("nextMonthToPay", () => {
  it("starts right after the paid-through month", () => {
    expect(nextMonthToPay("2026-12-01")).toBe("2027-01-01");
  });

  it("starts this month when nothing was paid yet", () => {
    expect(nextMonthToPay(null, new Date("2026-04-15T12:00:00Z"))).toBe("2026-04-01");
  });
});

describe("formatting", () => {
  it("writes months in Portuguese", () => {
    expect(formatMonth("2026-03-01")).toBe("março de 2026");
  });

  it("abbreviates only long month names", () => {
    expect(formatMonthShort(5)).toBe("maio");
    expect(formatMonthShort(9)).toBe("set.");
  });

  it("writes dates day first", () => {
    expect(formatDate("2026-01-05")).toBe("05/01/2026");
  });
});
