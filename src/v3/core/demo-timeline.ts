import { randomUUID } from "node:crypto";
import { dateKey, istInstant, shiftDateKey } from "@/lib/dates";
import type { Elder, SessionRecord, StoreData, TranscriptLine } from "@/lib/types";
import { DEMO_IDS } from "@/lib/auth/constants";
import type { Weekday } from "@/v3/contracts";

type DaySpec = {
  minutes: number;
  status: SessionRecord["status"];
  routine?: SessionRecord["routine"];
  knee?: boolean;
  cheerful?: boolean;
  tired?: boolean;
  grandson?: boolean;
  redFlag?: SessionRecord["redFlag"];
};

/**
 * Minutes / outcomes for offsets −13…0 (matches public/app/dashboard.html charts).
 * Rolling 7 (−6…0): 6 completed mornings, 54 minutes; Thu −1 best 10m; Wed −2 rest; knee on Sat/Mon/Tue (−6/−4/−3)
 * but Tue−3 is outside the “last 4 mornings” window used by Ask ANS copy (−3…0).
 */
const FOURTEEN_DAY: DaySpec[] = [
  { minutes: 9, status: "completed" },
  {
    minutes: 6,
    status: "stopped",
    redFlag: { category: "dizzy", term: "chakkar", tier: 1, quote: "chakkar sa aa raha hai" },
  },
  {
    minutes: 6,
    status: "stopped",
    redFlag: { category: "chest", term: "seene mein dard", tier: 1, quote: "seene mein dard" },
  },
  { minutes: 9, status: "completed", knee: true },
  { minutes: 0, status: "no_response" },
  { minutes: 0, status: "rescheduled" },
  { minutes: 0, status: "skipped", routine: "gentle" },
  { minutes: 10, status: "completed" },
  { minutes: 9, status: "completed", knee: true },
  { minutes: 8, status: "completed", knee: true },
  { minutes: 8, status: "completed", tired: true },
  { minutes: 0, status: "skipped", routine: "gentle" },
  { minutes: 10, status: "completed", cheerful: true },
  { minutes: 9, status: "completed", cheerful: true },
];

export function weekdayInKolkata(d: string): Weekday {
  const [y, m, day] = d.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
  const map: Weekday[] = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return map[wd]!;
}

function sessionTranscript(elder: Elder, spec: DaySpec): TranscriptLine[] {
  const lines: TranscriptLine[] = [
    { speaker: "sahara", text: `Namaste ${elder.salutation}`, at: 0 },
  ];
  let at = 900;
  if (spec.knee) {
    lines.push({ speaker: "elder", text: "ghutne mein thoda dard", at, via: "voice" });
    at += 2500;
  }
  if (spec.grandson) {
    lines.push({ speaker: "elder", text: "pota bahut khush hai", at, via: "voice" });
    at += 2200;
  }
  if (spec.tired) {
    lines.push({ speaker: "elder", text: "thoda thaka hua", at, via: "voice" });
    at += 2000;
  }
  if (spec.cheerful) {
    lines.push({ speaker: "elder", text: "aaj bahut accha laga", at, via: "voice" });
    at += 2000;
  }
  if (spec.routine === "gentle") {
    lines.push({ speaker: "elder", text: "aaj aaram", at, via: "voice" });
  }
  return lines;
}

function makeSession(elder: Elder, date: string, spec: DaySpec): SessionRecord {
  const start = istInstant(date, elder.callTime, 2);
  const durationMs = Math.max(60_000, spec.minutes * 60_000);
  const ended = new Date(start.getTime() + durationMs);
  const exercisesTotal = 3;
  const exercisesDone =
    spec.status === "completed" ? exercisesTotal : spec.minutes >= 6 ? 2 : 0;
  return {
    id: randomUUID(),
    elderId: elder.id,
    date,
    startedAt: start.toISOString(),
    endedAt: ended.toISOString(),
    status: spec.status,
    routine: spec.routine ?? "standard",
    painBefore: spec.knee ? "medium" : "low",
    painAfter: spec.knee ? "medium" : "low",
    exercisesDone,
    exercisesTotal,
    exercises: [],
    redFlag: spec.redFlag ?? null,
    concerns: spec.knee ? ["ghutne mein thoda dard"] : [],
    tomorrowConfirmed: true,
    keypadUsed: false,
    transcript: sessionTranscript(elder, spec),
    source: "seed",
  };
}

/** Replace demo-elder sessions with dashboard-aligned 14-day history. */
export function applyDemoElderTimeline(data: StoreData, now: Date = new Date()): void {
  const elder = data.elders.find((e) => e.id === DEMO_IDS.elder);
  if (!elder) return;
  const today = dateKey(now);
  const sessions: SessionRecord[] = [];
  FOURTEEN_DAY.forEach((spec, idx) => {
    const offset = idx - 13;
    const date = shiftDateKey(today, offset);
    const daySpec = { ...spec };
    const wd = weekdayInKolkata(date);
    if (wd === "Sun" && offset === -4) daySpec.grandson = true;
    sessions.push(makeSession(elder, date, daySpec));
  });
  data.sessions = [...data.sessions.filter((s) => s.elderId !== DEMO_IDS.elder), ...sessions];
  data.alerts = (data.alerts ?? []).filter((a) => a.elderId !== DEMO_IDS.elder);
  data.messages = (data.messages ?? []).filter((m) => m.elderId !== DEMO_IDS.elder);
}

export function rollingWeekMetrics(sessions: SessionRecord[], today: string) {
  const elderSessions = sessions.filter((s) => s.elderId === DEMO_IDS.elder);
  const days: { date: string; spec?: SessionRecord }[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = shiftDateKey(today, -i);
    const s = elderSessions.find((x) => x.date === date);
    days.push({ date, spec: s });
  }
  let minutesTotal = 0;
  let sessionsDone = 0;
  let bestDay: { weekday: Weekday; minutes: number } | undefined;
  const kneeDates: string[] = [];
  for (const { date, spec } of days) {
    if (!spec) continue;
    const mins = Math.max(0, Math.round((Date.parse(spec.endedAt) - Date.parse(spec.startedAt)) / 60_000));
    if (spec.status === "completed") {
      sessionsDone += 1;
      minutesTotal += mins;
      const wd = weekdayInKolkata(date);
      if (!bestDay || mins > bestDay.minutes) bestDay = { weekday: wd, minutes: mins };
    }
    if (spec.concerns?.some((c) => /ghut|knee/i.test(c)) || /ghutne/i.test(JSON.stringify(spec.transcript))) {
      kneeDates.push(date);
    }
  }
  return { sessionsDone, sessionDays: 7, minutesTotal, bestDay, kneeDates };
}

export function fourteenDayMinutes(sessions: SessionRecord[], today: string): number {
  return sessions
    .filter((s) => s.elderId === DEMO_IDS.elder)
    .filter((s) => {
      const off =
        (Date.parse(`${today}T12:00:00.000Z`) - Date.parse(`${s.date}T12:00:00.000Z`)) / 86_400_000;
      return off >= 0 && off <= 13;
    })
    .reduce((n, s) => {
      if (s.status !== "completed") return n;
      return n + Math.max(0, Math.round((Date.parse(s.endedAt) - Date.parse(s.startedAt)) / 60_000));
    }, 0);
}