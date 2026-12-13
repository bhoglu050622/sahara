import { describe, expect, it } from "vitest";
import { shiftDateKey } from "@/lib/dates";
import {
  calendarLegendStatuses,
  rollingCalendarWindow,
  type CalendarWindowDay,
  type SessionForStats,
} from "@/lib/stats";
import type { SessionStatus } from "@/lib/types";

const today = "2026-12-10";

function mk(date: string, status: SessionStatus): SessionForStats {
  return {
    id: `s-${date}`,
    date,
    status,
    redFlag: null,
    painBefore: null,
    painAfter: null,
    exercisesDone: 0,
    exercisesTotal: 4,
    transcript: [],
    startedAt: `${date}T02:00:00.000Z`,
  };
}

describe("rollingCalendarWindow", () => {
  it("includes today and the prior 14 days only (15 cells, no future)", () => {
    const days = rollingCalendarWindow([], today);
    expect(days).toHaveLength(15);
    expect(days[0]!.date).toBe(shiftDateKey(today, -14));
    expect(days.at(-1)!.date).toBe(today);
    expect(days.every((d) => d.date <= today)).toBe(true);
  });

  it("marks today and applies dominant status per day", () => {
    const sessions = [mk(shiftDateKey(today, -1), "stopped"), mk(today, "completed")];
    const days = rollingCalendarWindow(sessions, today);
    const yesterday = days.find((d) => d.date === shiftDateKey(today, -1))!;
    const todayCell = days.find((d) => d.date === today)!;
    expect(yesterday.status).toBe("stopped");
    expect(todayCell.isToday).toBe(true);
    expect(todayCell.status).toBe("completed");
  });
});

describe("calendarLegendStatuses", () => {
  it("lists only statuses that appear in the window, in priority order", () => {
    const days: CalendarWindowDay[] = [
      { date: "2026-12-08", isToday: false, status: "completed" },
      { date: "2026-12-09", isToday: false, status: "no_response" },
      { date: "2026-12-10", isToday: true, status: null },
    ];
    expect(calendarLegendStatuses(days)).toEqual(["completed", "no_response"]);
  });
});