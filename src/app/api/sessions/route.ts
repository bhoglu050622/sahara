import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { randomUUID } from "node:crypto";
import { dateKey } from "@/lib/dates";
import { buildArtifacts } from "@/lib/server/artifacts";
import { polishSummary, sendWhatsApp } from "@/lib/server/providers";
import {
  recordConsentDeclined,
  recordConsentGrant,
  recordConsentRevoked,
} from "@/lib/server/consent";
import { localeFromElder } from "@/lib/content";
import { enqueueEscalationLadder } from "@/lib/server/escalation";
import { readStore, updateStore } from "@/lib/server/store";
import { sessionPostSchema } from "@/lib/validation";
import type { PainLevel, RedFlag, RedFlagCategory, Routine, SessionRecord, SessionStatus, TranscriptLine } from "@/lib/types";

export const dynamic = "force-dynamic";

const clip = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");
const pain = (v: unknown) => (["low", "medium", "high"].includes(v as string) ? (v as PainLevel) : null);
const int = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
const iso = (v: unknown) => {
  const d = new Date(typeof v === "string" ? v : NaN);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

function sanitize(body: Record<string, unknown>, elderId: string): SessionRecord | null {
  const status = body.status as SessionStatus;
  if (!["completed", "skipped", "rescheduled", "stopped", "no_response", "incomplete"].includes(status)) {
    return null;
  }
  const rf = body.redFlag as Partial<RedFlag> | null | undefined;
  const redFlag: RedFlag | null =
    rf && ["chest", "breath", "dizzy", "fall", "sharp_pain", "bleeding", "keypad_pain"].includes(rf.category as string)
      ? { category: rf.category as RedFlagCategory, term: clip(rf.term, 80), quote: clip(rf.quote, 300) }
      : null;
  const transcript: TranscriptLine[] = (Array.isArray(body.transcript) ? body.transcript : [])
    .slice(0, 600)
    .map((l: Partial<TranscriptLine>) => ({
      speaker: l.speaker === "elder" || l.speaker === "system" ? l.speaker : "sahara",
      text: clip(l.text),
      alt: l.alt ? clip(l.alt) : undefined,
      at: int(l.at, 3_600_000),
      via: l.via && ["voice", "typed", "tap", "keypad"].includes(l.via) ? l.via : undefined,
      confidence: typeof l.confidence === "number" ? Math.max(0, Math.min(1, l.confidence)) : undefined,
    }));
  const startedAt = iso(body.startedAt);
  const exercisesTotal = int(body.exercisesTotal, 12);
  return {
    id: randomUUID(),
    elderId,
    date: dateKey(new Date(startedAt)),
    startedAt,
    endedAt: iso(body.endedAt),
    status,
    routine: (body.routine === "gentle" ? "gentle" : "standard") as Routine,
    painBefore: pain(body.painBefore),
    painAfter: pain(body.painAfter),
    exercisesDone: Math.min(int(body.exercisesDone, 12), exercisesTotal || 12),
    exercisesTotal,
    exercises: (Array.isArray(body.exercises) ? body.exercises : []).slice(0, 12).map((e) => clip(e, 60)),
    redFlag,
    concerns: (Array.isArray(body.concerns) ? body.concerns : []).slice(0, 10).map((c) => clip(c, 300)),
    tomorrowConfirmed: typeof body.tomorrowConfirmed === "boolean" ? body.tomorrowConfirmed : null,
    keypadUsed: body.keypadUsed === true,
    transcript,
    source: "browser",
  };
}

async function handleGET(_request: Request, auth: AuthContext) {
  const sessions = [...readStore().sessions]
    .filter((s) => auth.elderIds.includes(s.elderId))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return Response.json({ sessions });
}

async function handlePOST(request: Request, auth: AuthContext) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = sessionPostSchema.safeParse(raw);
  if (!parsed.success) return Response.json({ error: "Invalid session payload" }, { status: 422 });

  const elder = auth.elder;
  if (!elder) return Response.json({ error: "No elder profile" }, { status: 404 });
  const session = sanitize(parsed.data as Record<string, unknown>, elder.id);
  if (!session) return Response.json({ error: "Unknown session status" }, { status: 422 });

  const ledger = parsed.data.ledger;
  let alerts = buildArtifacts(elder, session).alerts;
  let messages = buildArtifacts(elder, session).messages;

  if (ledger?.outcome === "declined" || ledger?.outcome === "revoked") {
    const who = elder.salutation;
    const body =
      ledger.outcome === "revoked"
        ? `${who} ne Sahara ki roz ki call band kar di (0 / 'ab phone mat karna'). Ab scheduled call nahi jayegi.`
        : `${who} ne abhi Sahara ki madad ke liye haan nahi bola. Roz ki call tab tak nahi jayegi jab tak woh 1 dabakar ya haan bolkar sehmati na dein.`;
    messages = [
      {
        id: randomUUID(),
        elderId: elder.id,
        sessionId: session.id,
        to: elder.familyWhatsapp,
        toName: elder.familyName,
        body,
        kind: "summary",
        provider: "pending",
        status: "simulated",
        createdAt: new Date().toISOString(),
      },
    ];
    alerts = [
      {
        id: randomUUID(),
        elderId: elder.id,
        sessionId: session.id,
        severity: "info",
        reason: ledger.outcome === "revoked" ? "Consent revoked — calls paused" : "Consent pending — didn't agree yet",
        quote: "",
        createdAt: new Date().toISOString(),
        acknowledged: false,
      },
    ];
  }

  for (const m of messages) {
    if (m.kind === "summary" && ledger?.outcome !== "declined" && ledger?.outcome !== "revoked") {
      m.body = await polishSummary(m.body, session.id, elder.callLocale ?? elder.language);
    }
    const result = await sendWhatsApp(m.to, m.body, {
      sessionId: session.id,
      kind: m.kind,
      locale: elder.callLocale ?? elder.language,
      salutation: elder.salutation,
      quote: session.redFlag?.quote,
    });
    m.provider = result.provider;
    m.status = result.status;
    if (result.error) m.error = result.error;
    if (result.providerMessageId) m.providerMessageId = result.providerMessageId;
    if (result.deliveryStage) m.deliveryStage = result.deliveryStage;
    m.direction = "outbound";
    m.createdAt = new Date().toISOString();
  }

  updateStore((data) => {
    if (ledger) {
      const loc = ledger.locale ?? localeFromElder(elder.callLocale, elder.language);
      const method = ledger.method ?? (session.keypadUsed ? "keypad" : "voice");
      const evidence = ledger.evidence ?? [];
      const input = { elderId: elder.id, locale: loc, method, evidence };
      if (ledger.outcome === "granted") {
        recordConsentGrant(data, { ...input, routineSummaries: ledger.routineSummaries });
      } else if (ledger.outcome === "declined") {
        recordConsentDeclined(data, input);
      } else {
        recordConsentRevoked(data, input);
      }
    }
    data.sessions.push(session);
    data.alerts.push(...alerts);
    data.messages.push(...messages);
  });

  for (const a of alerts) {
    if (a.severity === "urgent") {
      await enqueueEscalationLadder(a, elder, { primaryWhatsAppAlreadySent: true });
    }
  }

  return Response.json({ session, alerts, messages }, { status: 201 });
}

export const GET = withAuth(handleGET, { elderScope: true });
export const POST = withAuth(handlePOST, { elderScope: true });