import { describe, expect, it } from "vitest";
import { dateKey, shiftDateKey } from "@/lib/dates";
import { buildSeedData, DEMO_IDS } from "@/lib/server/seed";
import {
  computeStats,
  formatThreeByThree,
  isSafeSession,
  threeByThree,
} from "@/lib/stats";
import { renderAlertMessage, renderSummaryMessage } from "@/lib/summary";
import type { SessionRecord } from "@/lib/types";

function session(overrides: Partial<SessionRecord> & Pick<SessionRecord, "date" | "status">): SessionRecord {
  return {
    id: "s",
    elderId: "e",
    startedAt: "",
    endedAt: "",
    routine: "standard",
    painBefore: null,
    painAfter: null,
    exercisesDone: 4,
    exercisesTotal: 4,
    exercises: [],
    redFlag: null,
    concerns: [],
    tomorrowConfirmed: null,
    keypadUsed: false,
    transcript: [],
    source: "browser",
    ...overrides,
  };
}

describe("threeByThree", () => {
  const today = "2026-12-10";

  it("counts safe completed days in the rolling 7-day window (target 3)", () => {
    const data = buildSeedData(new Date("2026-12-10T02:00:00.000Z"));
    const elderSessions = data.sessions.filter((s) => s.elderId === DEMO_IDS.elder);
    const t = threeByThree(elderSessions, today);
    expect(t.target).toBe(3);
    expect(t.safeDays).toBe(6);
    expect(t.met).toBe(true);
    expect(formatThreeByThree(t, true)).toBe("3/3");
    expect(formatThreeByThree(t, false)).toBe("3/3");
  });

  it("excludes stopped tier-1 days and no-response days", () => {
    const sessions = [
      session({ date: shiftDateKey(today, -1), status: "stopped", redFlag: { category: "chest", term: "x", quote: "q", tier: 1 } }),
      session({ date: shiftDateKey(today, -2), status: "completed" }),
      session({ date: shiftDateKey(today, -3), status: "no_response" }),
    ];
    expect(isSafeSession(sessions[0])).toBe(false);
    expect(isSafeSession(sessions[1])).toBe(true);
    expect(threeByThree(sessions, today).safeDays).toBe(1);
  });

  it("shows e.g. 2 of 3 when only two safe mornings", () => {
    const sessions = [
      session({ date: shiftDateKey(today, -1), status: "completed" }),
      session({ date: shiftDateKey(today, -2), status: "completed" }),
      session({ date: shiftDateKey(today, -3), status: "skipped" }),
    ];
    const t = threeByThree(sessions, today);
    expect(t.safeDays).toBe(2);
    expect(t.met).toBe(false);
    expect(formatThreeByThree(t, true)).toBe("2 of 3");
  });
});

describe("alert timeline seed", () => {
  it("includes ack time on older red-flag days", () => {
    const now = new Date("2026-12-10T02:00:00.000Z");
    const data = buildSeedData(now);
    const dizzyDay = shiftDateKey(dateKey(now), -12);
    const alert = data.alerts.find((a) => a.severity === "urgent" && data.sessions.some((s) => s.id === a.sessionId && s.date === dizzyDay));
    expect(alert?.acknowledged).toBe(true);
    expect(alert?.ackedAt).toBeTruthy();
    expect((alert?.ladder ?? []).some((e) => e.executedAt)).toBe(true);
  });
});

describe("computeStats", () => {
  it("aligns with golden seed for demo elder", () => {
    const now = new Date("2026-12-10T02:00:00.000Z");
    const data = buildSeedData(now);
    const sessions = data.sessions.filter((s) => s.elderId === DEMO_IDS.elder);
    const stats = computeStats(sessions, data.alerts.filter((a) => a.elderId === DEMO_IDS.elder), dateKey(now));
    expect(stats.threeByThree.safeDays).toBeGreaterThanOrEqual(3);
    expect(stats.threeByThree.safeDays).toBe(6);
    expect(stats.safeStreak).toBeGreaterThanOrEqual(1);
    expect(stats.lastPain).toBe("low");
  });
});

describe("message rendering by msg_locale", () => {
  const elder = buildSeedData().elders.find((e) => e.id === DEMO_IDS.elder)!;
  const base = buildSeedData().sessions.find((s) => s.elderId === DEMO_IDS.elder && s.status === "completed")!;

  it("changes alert copy by locale, not the stored quote", () => {
    const en = renderAlertMessage(
      { code: "alert.red_flag.tier1", params: { category: "dizzy", quote: "thoda chakkar aa raha hai" } },
      "en-IN",
    );
    const hi = renderAlertMessage(
      { code: "alert.red_flag.tier1", params: { category: "dizzy", quote: "thoda chakkar aa raha hai" } },
      "hi",
    );
    expect(en).toContain("Dizziness");
    expect(hi).toContain("चक्कर");
    expect(en).not.toBe(hi);
  });

  it("renders session summaries from codes", () => {
    const hiLatn = renderSummaryMessage(elder, base, "hi-Latn");
    const en = renderSummaryMessage(elder, base, "en-IN");
    expect(hiLatn).toContain("session kiya");
    expect(en).toContain("finished today's session");
    expect(hiLatn).not.toBe(en);
  });
});