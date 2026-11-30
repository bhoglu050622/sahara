import { describe, expect, it } from "vitest";
import { streakDays, todaySession } from "@/lib/elder-home";
import type { SessionRecord } from "@/lib/types";

const s = (date: string, status: SessionRecord["status"], startedAt = `${date}T02:00:00.000Z`) =>
  ({ id: `${date}-${status}-${startedAt}`, date, status, startedAt }) as SessionRecord;

describe("elder home stats", () => {
  it("keeps yesterday's streak before today's call", () => {
    const sessions = [s("2026-11-29", "completed"), s("2026-11-28", "completed"), s("2026-11-27", "completed")];
    expect(streakDays(sessions, "2026-11-30")).toBe(3);
  });

  it("counts today once it is completed", () => {
    const sessions = [s("2026-11-30", "completed"), s("2026-11-29", "completed")];
    expect(streakDays(sessions, "2026-11-30")).toBe(2);
  });

  it("breaks on a missed day", () => {
    const sessions = [s("2026-11-29", "completed"), s("2026-11-27", "completed")];
    expect(streakDays(sessions, "2026-11-30")).toBe(1);
  });

  it("picks today's latest session", () => {
    const sessions = [s("2026-11-30", "stopped", "2026-11-30T02:00:00.000Z"), s("2026-11-30", "completed", "2026-11-30T05:00:00.000Z")];
    expect(todaySession(sessions, "2026-11-30")?.status).toBe("completed");
  });
});

import { latestFamilyReply } from "@/lib/elder-home";
import type { WhatsAppMessage } from "@/lib/types";

describe("family reply on elder home", () => {
  const msg = (id: string, direction: "inbound" | "outbound", createdAt: string) => ({ id, direction, createdAt, body: id }) as WhatsAppMessage;
  const now = new Date("2026-11-30T08:00:00.000Z").getTime();
  it("shows the newest family reply from the last 24 hours", () => {
    const list = [msg("old", "inbound", "2026-11-28T08:00:00.000Z"), msg("a", "inbound", "2026-11-30T07:00:00.000Z"), msg("b", "inbound", "2026-11-30T07:30:00.000Z"), msg("out", "outbound", "2026-11-30T07:59:00.000Z")];
    expect(latestFamilyReply(list, now)?.id).toBe("b");
  });
  it("ignores stale replies", () => {
    expect(latestFamilyReply([msg("old", "inbound", "2026-11-28T08:00:00.000Z")], now)).toBeUndefined();
  });
});
