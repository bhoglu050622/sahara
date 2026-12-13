import { z } from "zod";
import { activeConsent } from "@/lib/server/consent";
import { getElder } from "@/lib/server/elders";
import { readStore, updateStore } from "@/lib/server/store";
import { withAdmin } from "@/lib/server/with-auth";
import { buildArtifacts } from "@/lib/server/artifacts";
import { polishSummary, sendWhatsApp } from "@/lib/server/providers";
import { enqueueEscalationLadder } from "@/lib/server/escalation";
import { localeFromElder } from "@/lib/content";
import { dateKey } from "@/lib/dates";
import { sessionPostSchema } from "@/lib/validation";
import type { PainLevel, RedFlag, RedFlagCategory, Routine, SessionRecord, SessionStatus, TranscriptLine } from "@/lib/types";
import { resolveElderLimits } from "@/lib/conversation/limits";
export const dynamic = "force-dynamic";

const clip = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");
const pain = (v: unknown) => (["low", "medium", "high"].includes(v as string) ? (v as PainLevel) : null);
const int = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
const iso = (v: unknown) => {
  const d = new Date(typeof v === "string" ? v : NaN);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

function buildSession(body: Record<string, unknown>, elderId: string, sessionId: string): SessionRecord | null {
  const status = body.status as SessionStatus;
  const rf = body.redFlag as Partial<RedFlag> | null | undefined;
  const redFlag: RedFlag | null =
    rf && ["chest", "breath", "dizzy", "fall", "sharp_pain", "bleeding", "keypad_pain"].includes(rf.category as string)
      ? { category: rf.category as RedFlagCategory, term: clip(rf.term, 80), quote: clip(rf.quote, 300), tier: rf.tier }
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
    id: sessionId,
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
    source: body.source === "phone" ? "phone" : "browser",
  };
}

const internalPostSchema = z.object({
  callId: z.string().min(1),
  elderId: z.string().min(1),
  // The gateway sends the call's IST date; the store derives it again, so it is accepted and ignored.
  session: sessionPostSchema.extend({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    source: z.enum(["browser", "phone"]).optional(),
  }),
});

async function handleGET(request: Request) {
  const url = new URL(request.url);
  const elderId = url.searchParams.get("elderId");
  if (!elderId) return Response.json({ error: "elderId required" }, { status: 400 });
  const store = readStore();
  const elder = getElder(store, elderId);
  if (!elder) return Response.json({ error: "Elder not found" }, { status: 404 });
  const consent = activeConsent(elder.id, store.consents ?? []);
  const limits = resolveElderLimits(elder.condition, elder.limits);
  const context = {
    elderId: elder.id,
    phone: elder.phone,
    salutation: elder.salutation,
    name: elder.name,
    language: elder.language,
    callLocale: elder.callLocale,
    callTime: elder.callTime,
    condition: elder.condition,
    limits,
    familyName: elder.familyName,
    ledgerConsentGranted: !!consent,
  };
  return Response.json({ context, sessionDate: dateKey() });
}

async function handlePOST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = internalPostSchema.safeParse(raw);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).slice(0, 8);
    console.warn("[sahara] internal session payload rejected:", fields.join("; "));
    return Response.json({ error: "Invalid session payload", fields }, { status: 422 });
  }

  const { callId, elderId, session: sessionWithDate } = parsed.data;
  const { date: _gatewayDate, ...sessionBody } = sessionWithDate;
  void _gatewayDate;
  const store = readStore();
  const existing = store.sessions.find((s) => s.id === callId);
  if (existing) {
    return Response.json({ session: existing, idempotent: true }, { status: 200 });
  }

  const elder = getElder(store, elderId);
  if (!elder) return Response.json({ error: "Elder not found" }, { status: 404 });

  const source = sessionBody.source === "browser" ? "browser" : "phone";
  const session = buildSession({ ...sessionBody, source }, elderId, callId);
  if (!session) return Response.json({ error: "Invalid session" }, { status: 422 });

  const built = buildArtifacts(elder, session);
  const alerts = [...built.alerts];
  const messages = [...built.messages];

  for (const m of messages) {
    if (m.kind === "summary") {
      m.body = await polishSummary(m.body, session.id, localeFromElder(elder.callLocale, elder.language));
    }
    const result = await sendWhatsApp(m.to, m.body, {
      sessionId: session.id,
      kind: m.kind,
      locale: localeFromElder(elder.callLocale, elder.language),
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

export const GET = withAdmin(handleGET);
export const POST = withAdmin(handlePOST);