import { readStore } from "@/lib/server/store";
import type { DashboardState } from "@/v3/contracts";
import type { P3StateExtras, WaKind } from "@/v3/contracts";
import { getRepo } from "@/v3/core/repo";
import { getSaharaEnv } from "@/lib/env";
import { demoNow } from "@/v3/core/demo-clock";
import { buildSeries14, buildWeekStats } from "@/v3/core/p3-seed-series";
import { computeAdaptivePacing, computeNextSession } from "@/v3/programs/p3-pacing";

function messageStage(waKind?: WaKind, kind?: string): string {
  const k = waKind ?? kind;
  switch (k) {
    case "answered":
    case "partial":
      return "Morning update";
    case "weekly_summary":
      return "Weekly summary";
    case "stop":
    case "calm_not_ok":
      return "Safety alert";
    default:
      if (kind === "summary") return "Voice note";
      return "Family update";
  }
}

function nextCallAt(ext: { callDays?: string[] }, callTime?: string): string {
  const now = demoNow();
  const time = callTime ?? "07:30";
  const [h, m] = time.split(":").map(Number);
  const next = new Date(now);
  next.setHours(h, m, 0, 0);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next.toISOString();
}

export function buildDashboardState(elderId: string): (DashboardState & P3StateExtras) | null {
  const data = readStore();
  getRepo();
  const elder = data.elders.find((e) => e.id === elderId);
  if (!elder) return null;
  const ext = data.elderExt?.[elderId];
  const program = data.programs?.find((p) => p.id === ext?.programId);
  const clinician = data.clinicians?.find((c) => c.id === program?.clinicianId);
  const today = demoNow().toISOString().slice(0, 10);
  const todayPlan = data.callPlans?.find((p) => p.elderId === elderId && p.date === today);

  const sessions = data.sessions
    .filter((s) => s.elderId === elderId)
    .slice(-14)
    .map((s) => ({
      date: s.date,
      status: s.status,
      minutes: Math.max(
        0,
        Math.round((Date.parse(s.endedAt) - Date.parse(s.startedAt)) / 60_000),
      ),
    }));

  const streakDays = sessions.filter(
    (s) => s.status === "completed" || s.status === "skipped",
  ).length;

  const messages =
    data.messages
      ?.filter((m) => m.elderId === elderId)
      .slice(-20)
      .map((m) => ({
        id: m.id,
        kind: (m.waKind ?? "summary") as import("@/v3/contracts").WaKind | "summary" | "alert",
        body: m.body,
        stage: messageStage(m.waKind, m.kind) ?? m.deliveryStage ?? "sent",
        at: m.createdAt,
        waKind: m.waKind,
        waMeUrl: m.waMeUrl,
      })) ?? [];

  const alerts =
    data.alerts
      ?.filter((a) => a.elderId === elderId)
      .slice(-10)
      .map((a) => ({
        id: a.id,
        severity: a.severity,
        reason: a.reason,
        at: a.createdAt,
        acked: a.acknowledged,
      })) ?? [];

  const env = getSaharaEnv();
  const telephonyEnv = process.env.SAHARA_TELEPHONY ?? "auto";
  const telephony: DashboardState["modes"]["telephony"] =
    telephonyEnv === "auto" || telephonyEnv === "exotel_ivr" || telephonyEnv === "vobiz_stream" || telephonyEnv === "browser" || telephonyEnv === "fake"
      ? telephonyEnv === "auto"
        ? "fake"
        : telephonyEnv
      : "fake";

  return {
    elder: {
      id: elder.id,
      callname: elder.salutation || elder.name,
      lang: ext?.callLang ?? "hi",
      phoneType: ext?.phoneType ?? "keypad",
      nextCallAt: nextCallAt(ext ?? {}, elder.callTime),
      city: ext?.city ?? elder.city ?? "Bengaluru",
    },
    family: {
      name: elder.familyName,
      relation: elder.familyRelation,
      whatsapp: elder.familyWhatsapp,
    },
    today: todayPlan,
    streakDays,
    last14: sessions,
    program: program
      ? {
          id: program.id,
          title: program.title,
          week: program.week,
          totalWeeks: program.totalWeeks,
          clinician: clinician?.name ?? "Dr. Neha Mehta",
          pacing: computeAdaptivePacing(elderId),
          nextSession: computeNextSession(elderId) ?? undefined,
        }
      : undefined,
    messages,
    alerts,
    modes: {
      telephony,
      whatsapp: env.mode === "demo" ? "simulated" : "wa_me",
      llm: process.env.GEMINI_API_KEY ? "gemini" : "template",
      stub: env.mode === "demo",
    },
    series14: buildSeries14(elderId),
    week: buildWeekStats(elderId),
  };
}