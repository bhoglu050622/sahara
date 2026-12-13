import { describe, expect, it } from "vitest";
import * as fc from "fast-check";
import { shiftDateKey } from "@/lib/dates";
import {
  computeStats,
  dayStatus,
  dominantDayStatus,
  isSafeSession,
  rollingWeekStrip,
  threeByThree,
  type SessionForStats,
} from "@/lib/stats";
import { STATUS_PRIORITY } from "@/lib/labels";
import type { SessionStatus } from "@/lib/types";

const statuses: SessionStatus[] = ["completed", "stopped", "no_response", "skipped", "rescheduled", "incomplete"];
const tier1Stop = { category: "chest" as const, term: "x", quote: "q", tier: 1 as const };

function mkSession(date: string, status: SessionStatus, id: string): SessionForStats {
  const redFlag = status === "stopped" ? tier1Stop : null;
  return {
    id,
    date,
    status,
    redFlag,
    painBefore: status === "completed" ? "medium" : null,
    painAfter: status === "completed" ? "low" : null,
    exercisesDone: status === "completed" ? 4 : 0,
    exercisesTotal: 4,
    transcript: [],
    startedAt: `${date}T02:00:00.000Z`,
  };
}

describe("stats coherence (property)", () => {
  const today = "2026-12-10";

  it("header, strip and calendar agree for random histories (200 runs)", () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            dayOffset: fc.integer({ min: -13, max: 0 }),
            status: fc.constantFrom(...statuses),
          }),
          { minLength: 0, maxLength: 20 },
        ),
        (rows) => {
          const byDate = new Map<string, SessionForStats>();
          rows.forEach((r, i) => {
            const date = shiftDateKey(today, r.dayOffset);
            byDate.set(date, mkSession(date, r.status, `s-${i}`));
          });
          const sessions = [...byDate.values()];

          const stats = computeStats(sessions, [], today);
          const strip = rollingWeekStrip(sessions, today);
          const headerSafe = stats.threeByThree.safeDays;
          const stripSafe = strip.filter((d) => d.isSafeNorthStar).length;
          expect(stripSafe).toBe(headerSafe);

          const headerDone = stats.weekDone;
          const stripDone = strip.filter((d) => d.isCompleted).length;
          expect(stripDone).toBe(headerDone);

          for (const cell of strip) {
            const daySessions = sessions.filter((s) => s.date === cell.date);
            expect(dominantDayStatus(daySessions)).toBe(cell.status);
            expect(dayStatus(daySessions)).toBe(cell.status);
          }

          let calendarSafe = 0;
          let calendarDone = 0;
          for (let i = 0; i < 7; i++) {
            const date = shiftDateKey(today, -i);
            const daySessions = sessions.filter((s) => s.date === date);
            if (daySessions.some(isSafeSession)) calendarSafe += 1;
            if (daySessions.some((s) => s.status === "completed")) calendarDone += 1;
          }
          expect(calendarSafe).toBe(headerSafe);
          expect(calendarDone).toBe(headerDone);
        },
      ),
      { numRuns: 200 },
    );
  });

  it("never picks a lower-priority status when a higher one exists", () => {
    fc.assert(
      fc.property(fc.subarray(STATUS_PRIORITY, { minLength: 1 }), (subset) => {
        const sessions = subset.map((status, i) => mkSession(today, status, `m-${i}`));
        const dominant = dominantDayStatus(sessions);
        expect(dominant).toBe(subset[0]);
      }),
      { numRuns: 50 },
    );
  });

  it("threeByThree matches manual safe-day set in the 7-day window", () => {
    const data = buildSessionsFixture();
    const t = threeByThree(data, today);
    const manual = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const d = shiftDateKey(today, -i);
      if (data.some((s) => s.date === d && s.status === "completed" && !s.redFlag)) manual.add(d);
    }
    expect(t.safeDays).toBe(manual.size);
  });
});

function buildSessionsFixture(): SessionForStats[] {
  return [-6, -5, -4, -2, 0].map((offset) => mkSession(shiftDateKey("2026-12-10", offset), "completed", `c${offset}`));
}