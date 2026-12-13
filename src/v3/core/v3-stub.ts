import type { AskAnswer, ContextSnapshot, DashboardState } from "@/v3/contracts";
import { buildDashboardState } from "@/v3/core/dashboard-state";
import { DEMO_IDS } from "@/lib/auth/constants";
import { getRepo } from "@/v3/core/repo";
import { EXERCISE_LIBRARY } from "@/v3/programs/library";
import { getContext } from "@/v3/context";
import { ask } from "@/v3/insights/ask";

export function defaultElderId(): string {
  return DEMO_IDS.elder;
}

export function stubDashboard(elderId = defaultElderId()): DashboardState {
  return buildDashboardState(elderId) ?? {
    elder: {
      id: elderId,
      callname: "Papa ji",
      lang: "hi",
      phoneType: "keypad",
      nextCallAt: new Date().toISOString(),
      city: "Bengaluru",
    },
    family: { name: "Rohit", whatsapp: "+919800011002" },
    streakDays: 6,
    last14: [],
    messages: [],
    alerts: [],
    modes: { telephony: "fake", whatsapp: "simulated", llm: "template", stub: true },
  };
}

export async function stubContext(elderId: string, date: string): Promise<ContextSnapshot> {
  return getContext(elderId, date);
}

export async function stubAsk(elderId: string, q: string): Promise<AskAnswer> {
  return ask(elderId, q, "en");
}

export function stubProgramsLibrary() {
  return { exercises: EXERCISE_LIBRARY, label: "Demo library, needs clinician review" };
}

export function stubCallsList(elderId: string, limit: number) {
  const repo = getRepo();
  return repo.calls().filter((c) => c.elderId === elderId).slice(0, limit);
}