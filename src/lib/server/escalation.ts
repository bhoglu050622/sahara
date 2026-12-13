import { randomUUID } from "node:crypto";
import { dateKey } from "@/lib/dates";
import { getDemoRungSnapshot } from "@/lib/demo-rung";
import { getSaharaEnv } from "@/lib/env";
import { toE164 } from "@/lib/phone";
import { buildEscalationTimelineRows, type TimelineRow } from "@/lib/escalation-display";
import { logProviderEvent } from "@/lib/server/provider-events";
import { telephonyWireVariants } from "@/lib/server/provider-payloads";
import { sendWhatsApp, telephonyProvider } from "@/lib/server/providers";
import { redis, remoteEnabled } from "@/lib/server/remote-store";
import { isAllowedPhone } from "@/lib/server/allowed-phones";
import { readStore, updateStore } from "@/lib/server/store";
import { buildUrgentAlertMessage } from "@/lib/summary";
import type { Alert, Elder, LadderEntry, LadderStep, RedFlagCategory, SessionRecord } from "@/lib/types";

const QUEUE_KEY = "q:escalate";
const DEDUPE_WINDOW_MS = 10 * 60_000;

const SCHEDULE_MINUTES = [0, 2, 5, 10] as const;

type Clock = () => number;
let clock: Clock = () => Date.now();

export function setEscalationClock(fn: Clock | null) {
  clock = fn ?? (() => Date.now());
}

/** In-process queue when Upstash is not configured (demo / tests). */
const memQueue = new Map<string, number>();

export function resetEscalationForTests() {
  memQueue.clear();
  setEscalationClock(null);
}

function queuePrefix(): string {
  return `${getSaharaEnv().mode}:escalate`;
}

function memberKey(alertId: string, offsetMin: number): string {
  return `${alertId}|${offsetMin}`;
}

async function zadd(score: number, member: string): Promise<void> {
  const r = redis();
  if (r) {
    await r.zadd(`${queuePrefix()}:${QUEUE_KEY}`, { score, member });
    return;
  }
  memQueue.set(member, score);
}

async function zrem(member: string): Promise<void> {
  const r = redis();
  if (r) {
    await r.zrem(`${queuePrefix()}:${QUEUE_KEY}`, member);
    return;
  }
  memQueue.delete(member);
}

async function zrangeDue(maxScore: number): Promise<string[]> {
  const r = redis();
  if (r) {
    const rows = await r.zrange(`${queuePrefix()}:${QUEUE_KEY}`, 0, maxScore, { byScore: true });
    return rows as string[];
  }
  return [...memQueue.entries()].filter(([, score]) => score <= maxScore).map(([m]) => m);
}

async function hasPendingSteps(alertId: string): Promise<boolean> {
  for (const min of SCHEDULE_MINUTES) {
    const key = memberKey(alertId, min);
    const r = redis();
    if (r) {
      const score = await r.zscore(`${queuePrefix()}:${QUEUE_KEY}`, key);
      if (score != null) return true;
    } else if (memQueue.has(key)) return true;
  }
  return false;
}

async function zremAllForAlert(alertId: string): Promise<void> {
  for (const min of SCHEDULE_MINUTES) {
    await zrem(memberKey(alertId, min));
  }
}

export function dedupeKeyFor(elderId: string, category: string, at = new Date(clock())): string {
  return `${elderId}:${category}:${dateKey(at)}`;
}

function alertCategory(alert: Alert): string {
  const match = alert.dedupeKey?.split(":")[1];
  if (match) return match;
  if (alert.severity === "urgent") return "tier1";
  return "info";
}

function secondaryContact(elder: Elder): { name: string; whatsapp: string } | null {
  if (elder.familySecondaryWhatsapp && elder.familySecondaryName) {
    return { name: elder.familySecondaryName, whatsapp: elder.familySecondaryWhatsapp };
  }
  return null;
}

function clinicianContact(elder: Elder): { whatsapp: string } | null {
  if (elder.clinicianWhatsapp) return { whatsapp: elder.clinicianWhatsapp };
  return null;
}

function canReachPhone(e164: string, elder: Elder): boolean {
  const mode = getSaharaEnv().mode;
  if (mode === "demo" || elder.isDemo) return false;
  if (mode === "live") return isAllowedPhone(e164);
  return true;
}

function logEscalationCall(to: string, label: string, sessionId: string | null, elder: Elder) {
  const variants = telephonyWireVariants(elder);
  const primary = variants[0]!;
  const body = { ...(typeof primary.request.body === "object" ? primary.request.body : {}), To: toE164(to) };
  logProviderEvent({
    kind: "telephony",
    label,
    provider: telephonyProvider(),
    mode: "mock",
    sessionId,
    request: { ...primary.request, body },
    variants,
    durationMs: 38,
  });
}

async function placeEscalationVoiceCall(
  to: string,
  label: string,
  sessionId: string | null,
  elder: Elder,
): Promise<void> {
  const dest = toE164(to);
  const digits = dest.replace(/\D/g, "");
  if (digits.endsWith(`11${2}`) || digits === "9112") {
    throw new Error("Refusing to dial emergency short code");
  }
  if (!canReachPhone(dest, elder)) {
    logEscalationCall(to, `${label} (demo/simulated)`, sessionId, elder);
    return;
  }
  // Vobiz / Exotel / Twilio: needs keys — mock wire log only until WP-13 carrier adapter lands.
  logEscalationCall(to, label, sessionId, elder);
}

function ensureLadder(alert: Alert): LadderEntry[] {
  if (!alert.ladder) alert.ladder = [];
  return alert.ladder;
}

function pushLadder(
  alert: Alert,
  step: LadderStep,
  scheduledAt: string,
  channel: string,
  detail: string,
  executedAt?: string,
) {
  const ladder = ensureLadder(alert);
  ladder.push({ step, scheduledAt, executedAt, channel, detail });
}

function urgentBody(elder: Elder, alert: Alert): string {
  const session =
    alert.sessionId != null ? readStore().sessions.find((s) => s.id === alert.sessionId) ?? null : null;
  const stub: SessionRecord =
    session ??
    ({
      id: alert.sessionId ?? randomUUID(),
      elderId: elder.id,
      date: dateKey(),
      startedAt: alert.createdAt,
      endedAt: alert.createdAt,
      status: "stopped",
      routine: "standard",
      painBefore: null,
      painAfter: null,
      exercisesDone: 0,
      exercisesTotal: 4,
      exercises: [],
      redFlag: alert.quote
        ? { category: "chest" as RedFlagCategory, term: "red flag", quote: alert.quote, tier: 1 }
        : null,
      concerns: [],
      tomorrowConfirmed: null,
      keypadUsed: false,
      transcript: [],
      source: "browser",
    } satisfies SessionRecord);
  return buildUrgentAlertMessage(elder, stub) ?? `Sahara urgent: ${alert.reason}. ${alert.quote}`;
}

async function runStep(alert: Alert, elder: Elder, offsetMin: number, opts: { primaryWhatsAppAlreadySent?: boolean }) {
  const nowIso = new Date(clock()).toISOString();
  const scheduledAt = new Date(Date.parse(alert.createdAt) + offsetMin * 60_000).toISOString();

  if (offsetMin === 0) {
    const parts: string[] = [];
    if (opts.primaryWhatsAppAlreadySent) {
      parts.push(`WhatsApp to ${elder.familyName} (primary, sent with session)`);
    } else {
      const body = urgentBody(elder, alert);
      await sendWhatsApp(elder.familyWhatsapp, body, {
        sessionId: alert.sessionId ?? undefined,
        kind: "alert",
        locale: elder.callLocale ?? elder.language,
        salutation: elder.salutation,
        quote: alert.quote,
      });
      parts.push(`WhatsApp to ${elder.familyName} (primary)`);
    }

    const rung = getDemoRungSnapshot();
    if (rung.rung === 0) {
      await placeEscalationVoiceCall(
        elder.familyWhatsapp,
        `Escalation voice call to ${elder.familyName}`,
        alert.sessionId,
        elder,
      );
      parts.push(`Voice call to ${elder.familyName} (L0 alert clip)`);
    }
    pushLadder(alert, "primary_whatsapp", scheduledAt, "multi", parts.join(" · "), nowIso);
    return;
  }

  if (offsetMin === 2) {
    const sec = secondaryContact(elder);
    const target = sec ?? { name: elder.familyName, whatsapp: elder.familyWhatsapp };
    const body = urgentBody(elder, alert);
    await sendWhatsApp(target.whatsapp, `[Secondary] ${body}`, {
      sessionId: alert.sessionId ?? undefined,
      kind: "alert",
      locale: elder.callLocale ?? elder.language,
      salutation: elder.salutation,
      quote: alert.quote,
    });
    await placeEscalationVoiceCall(
      target.whatsapp,
      `Escalation voice call to ${target.name}`,
      alert.sessionId,
      elder,
    );
    pushLadder(
      alert,
      "secondary_whatsapp",
      scheduledAt,
      "multi",
      `WhatsApp + voice to ${target.name} (secondary)`,
      nowIso,
    );
    return;
  }

  if (offsetMin === 5) {
    await placeEscalationVoiceCall(
      elder.phone,
      `Elder welfare check — ${elder.salutation}`,
      alert.sessionId,
      elder,
    );
    const welfare =
      "No acknowledgement yet. Please call your elder or request a welfare check via local emergency services if needed. Sahara does not dial emergency numbers.";
    await sendWhatsApp(elder.familyWhatsapp, welfare, {
      sessionId: alert.sessionId ?? undefined,
      kind: "alert",
    });
    pushLadder(
      alert,
      "elder_check",
      scheduledAt,
      "multi",
      `Called ${elder.salutation} ("Aap theek hain?") + welfare note to family`,
      nowIso,
    );
    return;
  }

  if (offsetMin === 10) {
    const clin = clinicianContact(elder);
    if (clin) {
      const body = `[Clinician] ${urgentBody(elder, alert)}`;
      await sendWhatsApp(clin.whatsapp, body, {
        sessionId: alert.sessionId ?? undefined,
        kind: "alert",
      });
      pushLadder(alert, "clinician_whatsapp", scheduledAt, "whatsapp", "Clinician contact notified", nowIso);
    } else {
      pushLadder(
        alert,
        "clinician_whatsapp",
        scheduledAt,
        "whatsapp",
        "No clinician contact on file — ladder ends",
        nowIso,
      );
    }
  }
}

export type EnqueueResult = { enqueued: boolean; alertId: string };

export async function enqueueEscalationLadder(
  alert: Alert,
  elder: Elder,
  opts: { primaryWhatsAppAlreadySent?: boolean } = {},
): Promise<EnqueueResult> {
  if (alert.severity !== "urgent") return { enqueued: false, alertId: alert.id };

  const category = alertCategory(alert);
  const key = alert.dedupeKey ?? dedupeKeyFor(elder.id, category, new Date(alert.createdAt));
  const now = clock();

  const duplicate = readStore().alerts.find(
    (a) =>
      a.id !== alert.id &&
      a.dedupeKey === key &&
      a.severity === "urgent" &&
      now - Date.parse(a.createdAt) < DEDUPE_WINDOW_MS &&
      a.escalationState != null &&
      a.escalationState !== "acked",
  );
  if (duplicate) return { enqueued: false, alertId: duplicate.id };

  updateStore((data) => {
    const found = data.alerts.find((a) => a.id === alert.id);
    if (!found) return;
    found.dedupeKey = key;
    found.escalationState = found.escalationState ?? "open";
    found.ladder = found.ladder ?? [];
  });

  const base = Date.parse(alert.createdAt);
  for (const min of SCHEDULE_MINUTES) {
    await zadd(base + min * 60_000, memberKey(alert.id, min));
  }

  // Run T+0 immediately when enqueued.
  setEscalationClock(() => Math.max(now, base));
  await tickEscalation(opts);

  return { enqueued: true, alertId: alert.id };
}

export async function tickEscalation(opts: { primaryWhatsAppAlreadySent?: boolean } = {}): Promise<number> {
  const now = clock();
  const due = await zrangeDue(now);
  let ran = 0;

  for (const member of due) {
    const [alertId, offsetStr] = member.split("|");
    const offsetMin = Number(offsetStr);
    if (!alertId || Number.isNaN(offsetMin)) {
      await zrem(member);
      continue;
    }

    let shouldRun = false;
    const elderRef = { current: null as Elder | null };

    updateStore((data) => {
      const alert = data.alerts.find((a) => a.id === alertId);
      if (!alert || alert.severity !== "urgent") return;
      if (alert.escalationState === "acked") return;
      const elder = data.elders.find((e) => e.id === alert.elderId);
      if (!elder) return;
      elderRef.current = elder;
      shouldRun = true;
    });

    if (!shouldRun || !elderRef.current) {
      await zrem(member);
      continue;
    }

    const alert = readStore().alerts.find((a) => a.id === alertId);
    if (!alert) {
      await zrem(member);
      continue;
    }

    await runStep(alert, elderRef.current, offsetMin, opts);
    await zrem(member);

    const pending = await hasPendingSteps(alertId);
    updateStore((data) => {
      const found = data.alerts.find((a) => a.id === alertId);
      if (!found) return;
      found.ladder = alert.ladder;
      if (found.escalationState === "open") found.escalationState = "notified";
      if (!pending && found.escalationState !== "acked") {
        found.escalationState = "exhausted";
      }
    });
    ran += 1;
  }

  return ran;
}

export async function acknowledgeEscalation(alertId: string): Promise<Alert | null> {
  await zremAllForAlert(alertId);
  let result: Alert | null = null;
  updateStore((data) => {
    const alert = data.alerts.find((a) => a.id === alertId);
    if (!alert) return;
    alert.acknowledged = true;
    alert.escalationState = "acked";
    alert.ackedAt = new Date(clock()).toISOString();
    result = alert;
  });
  return result;
}

export { buildEscalationTimelineRows, type TimelineRow };

/** Demo-only: process due ladder steps on read paths (no cron). */
export async function maybeTickEscalationOnRequest(): Promise<void> {
  if (getSaharaEnv().mode !== "demo" && !remoteEnabled()) return;
  await tickEscalation();
}