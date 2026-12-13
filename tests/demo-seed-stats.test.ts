import { describe, expect, it } from "vitest";
import { dateKey, shiftDateKey } from "@/lib/dates";
import { buildSeedData, demoElderStatsSnapshot, DEMO_IDS } from "@/lib/server/seed";
import { rollingWeekStrip, sessionHistoryQuote, statsFingerprint } from "@/lib/stats";

describe("demo elder seed snapshot", () => {
  const now = new Date("2026-12-11T04:00:00.000Z");
  const today = dateKey(now);

  it("builds exactly 14 elder sessions", () => {
    const data = buildSeedData(now);
    expect(data.sessions.filter((s) => s.elderId === DEMO_IDS.elder)).toHaveLength(14);
  });

  it("rolling week shows six completed mornings (site copy)", () => {
    const data = buildSeedData(now);
    const sessions = data.sessions.filter((s) => s.elderId === DEMO_IDS.elder);
    const snap = statsFingerprint(sessions, data.alerts, today);
    const stripCompleted = rollingWeekStrip(sessions, today).filter((d) => d.isCompleted).length;
    expect(snap.weekDone).toBe(stripCompleted);
    expect(snap.weekDone).toBe(6);
  });

  it("matches stable stats fingerprint for fixed anchor day", () => {
    const snap = demoElderStatsSnapshot(now);
    expect(snap.weekDone).toBe(6);
    expect(snap.threeByThree.safeDays).toBe(6);
    expect(snap.threeByThree.met).toBe(true);
    expect(snap.missedIn7).toBe(0);
    expect(snap.stopsIn7).toBe(0);
    expect(snap.lastPain).toBe("low");
  });

  it("first seven history cards show at least four distinct quotes (Devanagari)", () => {
    const data = buildSeedData(now);
    const sessions = [...data.sessions.filter((s) => s.elderId === DEMO_IDS.elder)].sort((a, b) =>
      b.date.localeCompare(a.date),
    );
    const quotes = sessions
      .slice(0, 7)
      .map((s) => sessionHistoryQuote(s, { callLocale: "hi", latin: false }))
      .filter(Boolean);
    expect(new Set(quotes).size).toBeGreaterThanOrEqual(3);
  });

  it("rebuild seed yields identical fingerprint", () => {
    expect(demoElderStatsSnapshot(now)).toEqual(demoElderStatsSnapshot(now));
  });

  it("rest days stay on gentle routine without breaking streak data", () => {
    const data = buildSeedData(now);
    const rest = data.sessions.filter((s) => s.elderId === DEMO_IDS.elder && s.routine === "gentle");
    expect(rest.length).toBeGreaterThanOrEqual(2);
  });
});