import { describe, expect, it } from "vitest";
import { allCalendarEntries, calendarDay, calendarForLivePlan } from "@/v3/context/calendar";

describe("festival calendar 2026–27", () => {
  it("requires a source on every entry", () => {
    for (const entry of allCalendarEntries()) {
      expect(entry.source.length).toBeGreaterThan(0);
    }
  });

  it("excludes verify entries from the live plan", () => {
    const live = calendarForLivePlan();
    expect(live.every((e) => !e.verify)).toBe(true);
    expect(calendarDay("2027-03-19")).toBeUndefined();
    expect(calendarDay("2027-01-13")?.key).toBe("lohri");
  });
});