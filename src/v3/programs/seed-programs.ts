import { randomUUID } from "node:crypto";
import type { CallEvent, PainScore } from "@/v3/contracts";
import type { Elder, StoreData } from "@/lib/types";
import { DEMO_IDS } from "@/lib/auth/constants";
import { dateKey } from "@/lib/dates";
import { V3_IDS } from "@/v3/core/demo-ids";
import { PHYSIO_REPORT_SEED } from "@/v3/programs/physio-report";

export interface ClinicianPerson {
  elderId: string;
  name: string;
  programId?: string;
  week?: number;
  city?: string;
}

const EXTRA_PEOPLE: Omit<ClinicianPerson, "elderId">[] = [
  { name: "Papa ji", programId: V3_IDS.program, week: 3, city: "Ludhiana" },
  { name: "Sharma ji", week: 2, city: "Delhi" },
  { name: "Kaur aunty", week: 1, city: "Chandigarh" },
  { name: "Biji", week: 4, city: "Amritsar" },
];

function shiftDateKey(base: string, offset: number): string {
  const d = new Date(`${base}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return dateKey(d);
}

function seedMarked(data: StoreData): boolean {
  return (data.painScores ?? []).some((p) => p.id.startsWith("e-seed-"));
}

export function ensureProgramsSeed(data: StoreData, now: Date = new Date()): void {
  if (seedMarked(data)) return;

  const today = dateKey(now);
  const program = (data.programs ?? []).find((p) => p.id === V3_IDS.program);
  if (!program) return;

  const week = PHYSIO_REPORT_SEED.week;
  const windowStart = shiftDateKey(program.startDate, (week - 1) * 7);

  const elders: Elder[] = [...(data.elders ?? [])];
  for (const person of EXTRA_PEOPLE) {
    if (person.name === "Papa ji") continue;
    const id = `demo-elder-${person.name.replace(/\s+/g, "-").toLowerCase()}`;
    if (elders.some((e) => e.id === id)) continue;
    elders.push({
      id,
      name: person.name,
      salutation: person.name,
      familyName: "Family",
      familyWhatsapp: "+919800019999",
      language: "hindi",
      callLocale: "hi",
      callTime: "08:00",
      phone: `+91980001${1000 + elders.length}`,
      city: person.city ?? "Bengaluru",
      familyRelation: "family",
      updatedAt: now.toISOString(),
      condition: "general_mobility",
      whatsappOptIn: true,
    });
  }
  data.elders = elders;

  const painScores: PainScore[] = [...(data.painScores ?? [])];
  const trend = PHYSIO_REPORT_SEED.painTrend;
  for (let day = 0; day < 7; day++) {
    const score = trend[day];
    if (!score) continue;
    painScores.push({
      id: `e-seed-pain-w${week}-d${day}`,
      elderId: program.elderId,
      programId: program.id,
      callId: `e-seed-call-w${week}-d${day}`,
      score: score as PainScore["score"],
      at: new Date(`${shiftDateKey(windowStart, day)}T08:30:00.000Z`).toISOString(),
    });
  }
  data.painScores = painScores;

  const calls = [...(data.calls ?? [])];
  const events: CallEvent[] = [...(data.callEvents ?? [])];
  for (let session = 0; session < PHYSIO_REPORT_SEED.sessions; session++) {
    const day = session + 1;
    const callId = `e-seed-call-w${week}-s${session}`;
    calls.push({
      id: callId,
      elderId: program.elderId,
      carrier: "fake",
      planId: data.callPlans?.[0]?.id ?? `plan-${today}`,
      phase: "ended",
      startedAt: new Date(`${shiftDateKey(windowStart, day)}T07:30:00.000Z`).toISOString(),
      endedAt: new Date(`${shiftDateKey(windowStart, day)}T07:45:00.000Z`).toISOString(),
      reason: "scheduled",
    });
    const repsThisSession = session === 0 ? 20 : session === 1 ? 18 : 14;
    events.push({
      id: randomUUID(),
      callId,
      elderId: program.elderId,
      carrier: "fake",
      kind: "step.completed",
      at: new Date(`${shiftDateKey(windowStart, day)}T07:40:00.000Z`).toISOString(),
      data: { exerciseId: "quad_set", reps: repsThisSession },
    });
    for (let h = 0; h < (session === 0 ? 4 : session === 1 ? 3 : 3); h++) {
      events.push({
        id: randomUUID(),
        callId,
        elderId: program.elderId,
        carrier: "fake",
        kind: "step.completed",
        at: new Date(`${shiftDateKey(windowStart, day)}T07:42:00.000Z`).toISOString(),
        data: { exerciseId: "quad_set", reps: 1, holdSec: 5 },
      });
    }
    if (session === 1) {
      events.push({
        id: randomUUID(),
        callId,
        elderId: program.elderId,
        carrier: "fake",
        kind: "plan.adjusted",
        at: new Date(`${shiftDateKey(windowStart, day)}T07:35:00.000Z`).toISOString(),
        data: {
          code: PHYSIO_REPORT_SEED.skipReason,
          exerciseIds: [PHYSIO_REPORT_SEED.skippedExerciseId],
        },
      });
    }
  }
  data.calls = calls;
  data.callEvents = events;

  void DEMO_IDS;
}

export function clinicianPeople(data: StoreData): ClinicianPerson[] {
  ensureProgramsSeed(data);
  return EXTRA_PEOPLE.map((p) => {
    const elderId =
      p.name === "Papa ji"
        ? DEMO_IDS.elder
        : `demo-elder-${p.name.replace(/\s+/g, "-").toLowerCase()}`;
    return { elderId, ...p };
  });
}