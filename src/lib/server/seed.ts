import { randomUUID } from "node:crypto";
import { runScript, type EngineConfig } from "@/lib/conversation/engine";
import { dateKey, istInstant, shiftDateKey } from "@/lib/dates";
import type { Elder, SessionRecord, StoreData, TranscriptLine, User } from "@/lib/types";
import { DEMO_ELDER_PHONE, DEMO_FAMILY_PHONE } from "@/lib/auth/constants";
import { buildArtifacts } from "./artifacts";

export const DEFAULT_ELDER: Omit<Elder, "id" | "updatedAt"> = {
  name: "Shyam Sundar Prasad",
  salutation: "Taya ji",
  phone: DEMO_ELDER_PHONE,
  language: "hindi",
  callTime: "07:30",
  condition: "knee_pain",
  city: "Indore (Vijay Nagar)",
  familyName: "Rohit Prasad",
  familyRelation: "Bhatija · Indian Army, Udhampur",
  familyWhatsapp: DEMO_FAMILY_PHONE,
};

type ScriptItem = Parameters<typeof runScript>[1][number];

interface DayPlan {
  offset: number;
  minutesLate?: number;
  script: ScriptItem[];
}

const completed = (before: string, after: string, feedback: string[] = ["theek hai", "haan", "theek", "haan theek laga"]) => [
  "haan ji",
  before,
  ...feedback,
  after,
  "haan",
];

const PLANS: DayPlan[] = [
  { offset: -14, script: completed("thoda", "thoda", ["theek hai", "haan", "thoda dard hai", "theek"]) },
  { offset: -13, script: ["ha chalo", "thoda sa", "theek", "haan ji", "theek hai", "theek", "kam hai", "haan ji"] },
  { offset: -12, script: completed("aaj bahut dard hai", "thoda") },
  { offset: -11, script: [{ silence: true }, { silence: true }] },
  { offset: -10, script: completed("thoda", "kam") },
  {
    offset: -9,
    script: ["hmm", "kya bola", { keypad: "1" }, { keypad: "2" }, { keypad: "1" }, { keypad: "1" }, { keypad: "1" }, { keypad: "1" }, { keypad: "1" }, { keypad: "1" }],
  },
  { offset: -8, script: ["abhi nahi beta", "nahi"] },
  { offset: -7, script: completed("kam", "kam", ["haan", "theek hai", "badhiya", "theek"]) },
  { offset: -6, script: ["haan ji", "thoda", "theek hai", "chakkar sa aa raha hai"] },
  { offset: -5, script: completed("bahut", "thoda") },
  { offset: -4, script: completed("थोड़ा", "कम", ["ठीक है", "हाँ", "ठीक", "हाँ जी"]) },
  { offset: -3, script: ["baad mein karenge", "haan"] },
  { offset: -3, minutesLate: 32, script: completed("kam", "kam") },
  { offset: -2, script: completed("kam", "kam", ["theek", "haan ji", "theek hai", "accha laga"]) },
  { offset: -1, script: completed("thoda", "kam") },
];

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
  };
  const { state, turns } = runScript(config, plan.script);
  let at = 0;
  const transcript: TranscriptLine[] = turns.map((t) => {
    const line: TranscriptLine = { speaker: t.speaker, text: t.text, alt: t.alt, at };
    if (t.speaker === "elder") {
      if (t.text.startsWith("[keypad")) line.via = "keypad";
      else if (t.text === "[silence]") {
        line.speaker = "system";
        line.text = "No response for 8 seconds";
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

/**
 * Stable ids for the demo accounts, so "Reset demo" (or a server restart that reseeds)
 * never invalidates the session cookie of someone who is signed in as Taya ji or Rohit.
 */
export const DEMO_IDS = {
  elder: "demo-elder-taya-ji",
  elderUser: "demo-user-elder",
  familyUser: "demo-user-family",
  familyLink: "demo-link-rohit-taya-ji",
} as const;

export function buildSeedData(now: Date = new Date()): StoreData {
  const elder: Elder = {
    ...DEFAULT_ELDER,
    id: DEMO_IDS.elder,
    updatedAt: now.toISOString(),
    age: 72,
    doctorLimits: "No high-impact jumps; stop if sharp knee pain.",
    whatsappOptIn: true,
  };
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
    elders: [elder],
    users,
    familyLinks: [{ id: DEMO_IDS.familyLink, familyUserId, elderId: elder.id, createdAt: now.toISOString() }],
    invites: [{ code: "482916", elderId: elder.id, elderUserId, createdAt: now.toISOString() }],
    sessions: [],
    messages: [],
    alerts: [],
    events: [],
  };
  for (const plan of PLANS) {
    const session = seedSession(elder, shiftDateKey(today, plan.offset), plan);
    data.sessions.push(session);
    const { alerts, messages } = buildArtifacts(elder, session);
    const sentAt = new Date(new Date(session.endedAt).getTime() + 60_000).toISOString();
    for (const a of alerts) data.alerts.push({ ...a, createdAt: session.endedAt, acknowledged: true });
    for (const m of messages) data.messages.push({ ...m, provider: "mock", status: "simulated", createdAt: sentAt });
  }
  return data;
}
