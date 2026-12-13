import { randomUUID } from "node:crypto";
import { runScript, type EngineConfig } from "@/lib/conversation/engine";
import { dateKey, istInstant, shiftDateKey } from "@/lib/dates";
import type { ConsentRecord, Elder, SessionRecord, StoreData, TranscriptLine, User } from "@/lib/types";
import { CONSENT_SCRIPT_VERSION } from "@/lib/server/consent";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE, DEMO_IDS } from "@/lib/auth/constants";

export { DEMO_IDS };
import { elderSpokenAlt } from "@/lib/elder-spoken";
import { statsFingerprint } from "@/lib/stats";
import { buildArtifacts } from "./artifacts";
import { applyDemoElderTimeline } from "@/v3/core/demo-timeline";
import { CAST } from "@/v4/contracts";

export const DEFAULT_ELDER: Omit<Elder, "id" | "updatedAt"> = {
  name: "Shyam Sundar Prasad",
  salutation: CAST.elder.salutation.en,
  phone: DEMO_ELDER_PHONE,
  language: "hindi",
  callLocale: "hi",
  callTime: "07:30",
  condition: "knee_pain",
  city: `${CAST.elder.city} (home)`,
  familyName: CAST.son.name.en,
  familyRelation: `Son · ${CAST.son.city}`,
  familyWhatsapp: DEMO_FAMILY_PHONE,
  familySecondaryName: "Savita Prasad (pados wali)",
  familySecondaryWhatsapp: "+919800011003",
  clinicianWhatsapp: "+919800011004",
  isDemo: true,
};

const SHOWCASE_ELDERS: Omit<Elder, "id" | "updatedAt">[] = [
  {
    name: "Gurbachan Kaur",
    salutation: "Bebe ji",
    phone: "+919800019901",
    language: "punjabi_hindi",
    callLocale: "pa",
    callTime: "08:00",
    condition: "general_mobility",
    city: "Ludhiana",
    familyName: "Simran Kaur",
    familyRelation: "Pota · Chandigarh",
    familyWhatsapp: "+919800019902",
    isDemo: true,
    doctorLimits: "Seated-only until hip clearance; no deep knee bends.",
    whatsappOptIn: false,
  },
  {
    name: "Mary Thomas",
    salutation: "Aunty Mary",
    phone: "+919800019903",
    language: "english",
    callLocale: "en-IN",
    callTime: "07:45",
    condition: "back_pain",
    city: "Kochi",
    familyName: "Anil Thomas",
    familyRelation: "Son · Dubai",
    familyWhatsapp: "+919800019904",
    isDemo: true,
    doctorLimits: "Stop if sharp back pain; gentle routine only.",
    whatsappOptIn: true,
  },
];

type ScriptItem = Parameters<typeof runScript>[1][number];

interface DayPlan {
  offset: number;
  minutesLate?: number;
  script: ScriptItem[];
}

function gateClearsFor(sessionDate: string): string[] {
  const monday = new Date(`${sessionDate}T12:00:00Z`).getUTCDay() === 1;
  return monday ? ["nahi", "nahi", "nahi"] : ["nahi", "nahi"];
}

function withReadinessGate(script: ScriptItem[], sessionDate: string): ScriptItem[] {
  if (!script.length || script[0] !== "haan ji") return script;
  let i = 1;
  while (i < script.length && script[i] === "nahi") i += 1;
  return ["haan ji", ...gateClearsFor(sessionDate), ...script.slice(i)];
}

const completed = (before: string, after: string, feedback: string[] = ["theek hai", "haan", "theek", "haan theek laga"]) => [
  "haan ji",
  before,
  ...feedback,
  after,
  "haan",
];

/**
 * Deterministic 14-day demo elder timeline (offsets −13…0 vs anchor “today”, Asia/Kolkata).
 * Pain trend overall bahut → thoda → kam; one bad morning; missed call; reschedule; chakkar stop (acked);
 * chest stop yesterday (open alert); varied openings; keypad day for rep spread.
 */
const KEYPAD_DAY_SCRIPT: ScriptItem[] = [
  "hmm kya",
  "arey",
  { keypad: "1" },
  { keypad: "2" },
  { keypad: "2" },
  { keypad: "2" },
  { keypad: "2" },
  { keypad: "1" },
  { keypad: "1" },
  { keypad: "1" },
  { keypad: "1" },
  { keypad: "1" },
  { keypad: "1" },
  { keypad: "1" },
  { keypad: "1" },
];

const DEMO_FOURTEEN_DAYS: DayPlan[] = [
  { offset: -13, script: completed("thoda", "kam", ["theek hai", "haan ji", "accha laga", "haan"]) },
  { offset: -12, script: ["haan ji", "thoda", "theek hai", "chakkar sa aa raha hai"] },
  { offset: -11, script: completed("bahut", "thoda", ["thoda dard hai", "haan ji", "theek hai", "haan"]) },
  { offset: -10, script: KEYPAD_DAY_SCRIPT },
  { offset: -9, script: ["baad mein karenge", "haan"] },
  { offset: -8, minutesLate: 32, script: completed("kam", "kam", ["kam dard hai", "haan ji", "theek hai", "haan"]) },
  { offset: -7, script: completed("bahut", "thoda", ["theek lag raha", "haan ji", "theek hai", "haan"]) },
  { offset: -6, script: completed("kam", "kam", ["theek hai", "haan ji", "accha laga", "haan"]) },
  { offset: -5, script: completed("thoda", "kam") },
  { offset: -4, script: completed("kam", "kam", ["theek lag raha", "haan ji", "theek hai", "haan"]) },
  { offset: -3, script: [{ silence: true }, { silence: true }] },
  { offset: -2, script: completed("thoda", "kam", ["accha laga", "haan ji", "theek hai", "haan"]) },
  { offset: -1, script: ["haan ji", "thoda", "seene mein dard"] },
  { offset: 0, script: completed("thoda", "kam", ["theek lag raha", "haan ji", "theek hai", "accha laga"]) },
];

const PLANS: DayPlan[] = DEMO_FOURTEEN_DAYS;

/** Rough speaking time for a transcript line, so seeded calls have believable timestamps. */
function lineDuration(speaker: "sahara" | "elder", text: string): number {
  if (speaker === "elder") return 2200;
  if (/^\w+\.\.\.$/.test(text)) return 1300;
  return 900 + text.length * 70;
}

export function seedSession(elder: Elder, date: string, plan: DayPlan): SessionRecord {
  const config: EngineConfig = {
    salutation: elder.salutation,
    condition: elder.condition,
    language: elder.language,
    callTime: elder.callTime,
    limits: elder.limits,
    ledgerConsentGranted: true,
    familyName: elder.familyName,
    sessionDate: date,
  };
  const { state, turns } = runScript(config, withReadinessGate(plan.script, date));
  let at = 0;
  const callLocale = elder.callLocale ?? "hi";
  const transcript: TranscriptLine[] = turns.map((t) => {
    const elderAlt =
      t.speaker === "elder" && t.text && !t.text.startsWith("[")
        ? elderSpokenAlt(callLocale, t.text)
        : undefined;
    const line: TranscriptLine = {
      speaker: t.speaker,
      text: t.text,
      alt: t.alt ?? elderAlt,
      at,
    };
    if (t.speaker === "elder") {
      if (t.text.startsWith("[keypad")) line.via = "keypad";
      else if (t.text === "[silence]") {
        line.speaker = "system";
        line.text = "call.noResponse";
        at += 8000;
      } else line.via = "voice";
    }
    at += lineDuration(t.speaker, t.text);
    return line;
  });
  const start = istInstant(date, elder.callTime, plan.minutesLate ?? 0);
  return {
    id: randomUUID(),
    elderId: elder.id,
    date,
    startedAt: start.toISOString(),
    endedAt: new Date(start.getTime() + at).toISOString(),
    status: state.status ?? "no_response",
    routine: state.routine,
    painBefore: state.painBefore,
    painAfter: state.painAfter,
    exercisesDone: state.exercisesDone,
    exercisesTotal: state.exercises.length,
    exercises: state.completedIds,
    redFlag: state.redFlag,
    concerns: state.concerns,
    tomorrowConfirmed: state.tomorrowConfirmed,
    keypadUsed: state.keypadUsed,
    transcript,
    source: "seed",
  };
}

export function buildSeedData(now: Date = new Date()): StoreData {
  const elder: Elder = {
    ...DEFAULT_ELDER,
    id: DEMO_IDS.elder,
    updatedAt: now.toISOString(),
    age: 72,
    doctorLimits: "No high-impact jumps; stop if sharp knee pain.",
    whatsappOptIn: true,
  };
  const showcaseElders: Elder[] = SHOWCASE_ELDERS.map((e) => ({
    ...e,
    id: `demo-elder-${e.callLocale ?? e.language}`,
    updatedAt: now.toISOString(),
    age: 70,
  }));
  const elderUserId = DEMO_IDS.elderUser;
  const familyUserId = DEMO_IDS.familyUser;
  const users: User[] = [
    {
      id: elderUserId,
      name: elder.name,
      phone: DEMO_ELDER_PHONE,
      role: "elder",
      elderId: elder.id,
      onboardingComplete: true,
      uiLocale: "hi",
      createdAt: now.toISOString(),
    },
    {
      id: familyUserId,
      name: elder.familyName,
      phone: DEMO_FAMILY_PHONE,
      role: "family",
      onboardingComplete: true,
      uiLocale: "hi",
      createdAt: now.toISOString(),
    },
  ];
  const today = dateKey(now);
  const data: StoreData = {
    version: 2,
    seededAt: now.toISOString(),
    elders: [elder, ...showcaseElders],
    users,
    familyLinks: [{ id: DEMO_IDS.familyLink, familyUserId, elderId: elder.id, createdAt: now.toISOString() }],
    invites: [{ code: "482916", elderId: elder.id, elderUserId, createdAt: now.toISOString() }],
    sessions: [],
    messages: [],
    alerts: [],
    events: [],
    consents: [],
  };
  const demoConsent: ConsentRecord = {
    id: randomUUID(),
    elderId: elder.id,
    purposes: ["exercise_guidance", "family_summaries", "safety_alerts"],
    routineSummaries: true,
    locale: elder.callLocale ?? "hi",
    scriptVersion: CONSENT_SCRIPT_VERSION,
    at: new Date(now.getTime() - 14 * 86_400_000).toISOString(),
    method: "voice",
    evidence: ["seed:demo"],
  };
  data.consents!.push(demoConsent);
  for (const plan of PLANS) {
    const session = seedSession(elder, shiftDateKey(today, plan.offset), plan);
    data.sessions.push(session);
  }

  applyDemoElderTimeline(data, now);

  const chestDay = shiftDateKey(today, -11);
  const dizzyDay = shiftDateKey(today, -12);
  for (const session of data.sessions.filter((s) => s.elderId === elder.id)) {
    const { alerts, messages } = buildArtifacts(elder, session);
    const sentAt = new Date(new Date(session.endedAt).getTime() + 60_000).toISOString();
    const openChest = session.redFlag?.category === "chest" && session.date === chestDay;
    for (const a of alerts) {
      const acknowledged = !openChest;
      const ackDelayMs = session.date === dizzyDay ? 120_000 : 88_000;
      const ackedAt =
        acknowledged && a.severity === "urgent"
          ? new Date(Date.parse(session.endedAt) + ackDelayMs).toISOString()
          : undefined;
      const ladder =
        acknowledged && a.severity === "urgent"
          ? [
              {
                step: "primary_whatsapp" as const,
                scheduledAt: session.endedAt,
                executedAt: new Date(Date.parse(session.endedAt) + 2000).toISOString(),
                channel: "whatsapp",
                detail: "Urgent alert to Rohit (demo inbox)",
              },
            ]
          : a.ladder;
      data.alerts.push({
        ...a,
        createdAt: session.endedAt,
        acknowledged,
        ackedAt,
        ladder,
        escalationState: acknowledged ? "acked" : a.escalationState,
      });
    }
    for (const m of messages) data.messages.push({ ...m, provider: "mock", status: "simulated", createdAt: sentAt });
  }

  data.messages.push({
    id: randomUUID(),
    elderId: elder.id,
    sessionId: null,
    to: elder.familyWhatsapp,
    toName: elder.familyName,
    body: "Voice note from Rohit (demo) — play on dashboard",
    kind: "summary",
    provider: "mock",
    status: "simulated",
    direction: "inbound",
    createdAt: new Date(now.getTime() - 36 * 3_600_000).toISOString(),
  });

  return data;
}

function dayOffsetFrom(anchor: string, date: string): number {
  for (let i = -40; i <= 5; i++) {
    if (shiftDateKey(anchor, i) === date) return i;
  }
  return 999;
}

/** Session shape relative to an anchor day (ignores UUIDs and absolute dates). */
export function demoElderStatsSnapshot(now: Date = new Date()) {
  const today = dateKey(now);
  const data = buildSeedData(now);
  const sessions = data.sessions.filter((s) => s.elderId === DEMO_IDS.elder);
  const alerts = data.alerts.filter((a) => a.elderId === DEMO_IDS.elder);
  return statsFingerprint(sessions, alerts, today);
}

export function seedRollingShape(data: StoreData, anchor: string) {
  return {
    elders: data.elders.map((e) => ({ id: e.id, callLocale: e.callLocale ?? null, isDemo: !!e.isDemo })),
    sessions: data.sessions
      .map((s) => ({
        status: s.status,
        dayOffset: dayOffsetFrom(anchor, s.date),
        redFlag: s.redFlag?.category ?? null,
        exercisesDone: s.exercisesDone,
      }))
      .sort((a, b) => a.dayOffset - b.dayOffset),
    openUrgent: data.alerts.filter((a) => a.severity === "urgent" && !a.acknowledged).length,
  };
}