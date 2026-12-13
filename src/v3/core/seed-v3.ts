import { randomUUID } from "node:crypto";
import { DEMO_IDS } from "@/lib/auth/constants";
import type { StoreData } from "@/lib/types";
import {
  DEFAULT_PAIN_RULES,
  type CallPlan,
  type CallRecordV3,
  type Clinician,
  type ElderExt,
  type Program,
  type VoiceNote,
  type Weekday,
} from "@/v3/contracts";
import { EXERCISE_LIBRARY } from "@/v3/programs/library";
import { dateKey, shiftDateKey } from "@/lib/dates";
import { buildSeedData } from "@/lib/server/seed";
import { replaceStore } from "@/lib/server/store";
import { ensureProgramsSeed } from "@/v3/programs/seed-programs";
import { rollingWeekMetrics } from "@/v3/core/demo-timeline";
import { CAST } from "@/v4/contracts";

import { DEMO_CLINICIAN_PHONE, V3_IDS } from "@/v3/core/demo-ids";
export { DEMO_CLINICIAN_PHONE, V3_IDS };

function shiftDateKeyLocal(base: string, offsetDays: number): string {
  return shiftDateKey(base, offsetDays);
}

export function applyV3Seed(data: StoreData, now: Date = new Date()): StoreData {
  const elderId = DEMO_IDS.elder;
  const today = dateKey(now);
  const elder = data.elders.find((e) => e.id === elderId);
  if (elder) {
    elder.salutation = CAST.elder.salutation.en;
    elder.familyName = CAST.son.name.en;
    elder.familyRelation = `Son · ${CAST.son.city}`;
    elder.city = `${CAST.elder.city} (home)`;
  }

  const clinician: Clinician = {
    id: V3_IDS.clinician,
    name: "Dr. Neha Mehta",
    nameHi: "डॉ. नेहा मेहता",
    role: "physio",
    whatsapp: DEMO_CLINICIAN_PHONE,
    clinic: `${CAST.elder.city} home visits`,
    code: "NEHA2026",
  };

  const program: Program = {
    id: V3_IDS.program,
    elderId,
    clinicianId: clinician.id,
    kind: "post_surgery_knee",
    title: {
      en: "Knee recovery — week 3 of 6",
      hi: "Ghutna recovery — hafte 3, kul 6",
    },
    week: 3,
    totalWeeks: 6,
    exercises: [
      { exerciseId: "quad_set", reps: 10, sets: 2, holdSec: 5 },
      { exerciseId: "heel_slide", reps: 8, sets: 2 },
      { exerciseId: "step_up", reps: 6, sets: 1 },
    ],
    painRules: DEFAULT_PAIN_RULES,
    startDate: shiftDateKeyLocal(today, -14),
    status: "active",
    updatedAt: now.toISOString(),
  };

  const callTime = elder?.callTime ?? "07:30";
  const elderExt: ElderExt = {
    elderId,
    phoneType: "keypad",
    callLang: "hi",
    callTime,
    callDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    city: CAST.elder.city,
    screening: { heart: false, fall: false, joint: true, avoid: "No high-impact jumps" },
    observes: ["ekadashi"],
    programId: program.id,
    medicines: [
      {
        id: V3_IDS.medicineBp,
        name: "BP tablet",
        spoken: { en: "BP tablet", hi: "BP ki goli" },
        time: "08:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      },
    ],
  };

  const tomorrow = shiftDateKeyLocal(today, 1);
  const todayPlan: CallPlan = {
    id: `plan-${elderId}-${today}`,
    elderId,
    date: today,
    lang: "hi",
    source: "program",
    programId: program.id,
    steps: ["greeting", "feel_check", "exercise", "closing"],
    exercises: [
      { exerciseId: "quad_set", reps: 10, sets: 3, holdSec: 5, paceFactor: 1 },
      { exerciseId: "heel_slide", reps: 10, sets: 2, paceFactor: 1 },
      { exerciseId: "ankle_pump", reps: 20, sets: 1, paceFactor: 1 },
    ],
    adjustments: [],
    medicineIds: [V3_IDS.medicineBp],
    memoryCheck: false,
    createdAt: now.toISOString(),
  };

  const tomorrowPlan: CallPlan = {
    ...todayPlan,
    id: `plan-${elderId}-${tomorrow}`,
    date: tomorrow,
    exercises: [
      { exerciseId: "arm_raise", reps: 12, sets: 2, paceFactor: 1 },
      { exerciseId: "shoulder_roll", reps: 8, sets: 2, paceFactor: 1, skipped: "limits_skip" },
    ],
    adjustments: [
      {
        code: "limits_skip",
        detail: { en: "Knee lifts stay paused", hi: "Ghutne ki kasrat abhi band" },
        exerciseIds: ["knee_extension"],
      },
    ],
    createdAt: now.toISOString(),
  };

  const demoSessions = data.sessions.filter((s) => s.elderId === elderId).slice(0, 14);
  const calls: CallRecordV3[] = demoSessions.map((s, idx) => ({
    id: `v3-call-${s.id}`,
    elderId,
    carrier: idx % 3 === 0 ? "fake" : "exotel_ivr",
    planId: todayPlan.id,
    phase: s.status === "completed" ? "ended" : s.status === "stopped" ? "stopped" : "ended",
    startedAt: s.startedAt ?? s.date,
    endedAt: s.endedAt,
    stopReason: s.status === "stopped" ? "keypad_9" : undefined,
    legacySessionId: s.id,
    reason: "scheduled",
  }));

  const voiceNote: VoiceNote = {
    id: V3_IDS.voiceNote,
    elderId,
    from: "Rohit",
    durationSec: 12,
    path: "/audio/en-demo-voicenote.mp3",
    mime: "audio/mpeg",
    playable: ["fake", "browser"],
    createdAt: new Date(`${shiftDateKeyLocal(today, -1)}T08:00:00.000Z`).toISOString(),
  };

  if (!data.users.some((u) => u.phone === DEMO_CLINICIAN_PHONE)) {
    data.users.push({
      id: "demo-user-clinician",
      name: clinician.name,
      phone: DEMO_CLINICIAN_PHONE,
      role: "clinician",
      onboardingComplete: true,
      uiLocale: "en-IN",
      createdAt: now.toISOString(),
    });
  }

  data.version = 3;
  data.elderExt = { [elderId]: elderExt };
  data.clinicians = [clinician];
  data.programs = [program];
  data.callPlans = [todayPlan, tomorrowPlan];
  data.calls = calls;
  data.callEvents = [];
  data.callTraces = {};
  data.painScores = [];
  data.medicineAcks = [];
  data.voiceNotes = [voiceNote];
  data.contextSnapshots = [];
  data.moodSignals = [];
  data.memoryChecks = [];
  data.weeklySummaries = [];
  data.physioReports = [];
  data.clinicianNotes = [];
  data.missedCallRequests = [];
  data.jobs = [];

  ensureProgramsSeed(data, now);
  void EXERCISE_LIBRARY;
  return data;
}

export function reseedV3Canonical(now: Date = new Date()): StoreData {
  return replaceStore(applyV3Seed(buildSeedData(now), now));
}

export function kneeMentionDays(): Weekday[] {
  return ["Tue", "Sat", "Mon"];
}

/** Dashboard-facing counters for tests */
export function expectedDashboardMetrics(now: Date = new Date()) {
  const today = dateKey(now);
  const data = buildSeedData(now);
  applyV3Seed(data, now);
  const week = rollingWeekMetrics(data.sessions, today);
  return {
    morningsOf7: week.sessionsDone,
    totalMinutesWeek: week.minutesTotal,
    kneeMentionWeekdays: kneeMentionDays(),
    programWeek: 3,
    programTotalWeeks: 6,
    bestWeekday: week.bestDay?.weekday ?? "Thu",
    bestMinutes: week.bestDay?.minutes ?? 10,
  };
}

export function seedCallId(): string {
  return randomUUID();
}
