import { withStore } from "@/lib/server/store";
import { randomUUID } from "node:crypto";
import { dateKey } from "@/lib/dates";
import { buildArtifacts } from "@/lib/server/artifacts";
import { polishSummary, sendWhatsApp } from "@/lib/server/providers";
import { currentUser } from "@/lib/auth/server-user";
import { elderForUser } from "@/lib/server/elders";
import { readStore, updateStore } from "@/lib/server/store";
import type { PainLevel, RedFlag, RedFlagCategory, Routine, SessionRecord, SessionStatus, TranscriptLine } from "@/lib/types";

export const dynamic = "force-dynamic";

const STATUSES: SessionStatus[] = ["completed", "skipped", "rescheduled", "stopped", "no_response"];
const PAINS: PainLevel[] = ["low", "medium", "high"];
const FLAGS: RedFlagCategory[] = ["chest", "breath", "dizzy", "fall", "sharp_pain", "bleeding", "keypad_pain"];

const clip = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : "");
const pain = (v: unknown) => (PAINS.includes(v as PainLevel) ? (v as PainLevel) : null);
const int = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round(Number(v) || 0)));
const iso = (v: unknown) => {
  const d = new Date(typeof v === "string" ? v : NaN);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

function sanitize(body: Record<string, unknown>, elderId: string): SessionRecord | null {
  const status = body.status as SessionStatus;
  if (!STATUSES.includes(status)) return null;
  const rf = body.redFlag as Partial<RedFlag> | null | undefined;
  const redFlag: RedFlag | null =
    rf && FLAGS.includes(rf.category as RedFlagCategory)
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

async function handleGET() {
  const sessions = [...readStore().sessions].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  return Response.json({ sessions });
}

async function handlePOST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const elder = elderForUser(readStore(), user);
  if (!elder) return Response.json({ error: "No elder profile" }, { status: 404 });
  const session = sanitize(body ?? {}, elder.id);
  if (!session) return Response.json({ error: "Unknown session status" }, { status: 422 });

  const { alerts, messages } = buildArtifacts(elder, session);
  for (const m of messages) {
    if (m.kind === "summary") m.body = await polishSummary(m.body, session.id);
    const result = await sendWhatsApp(m.to, m.body, { sessionId: session.id, kind: m.kind });
    m.provider = result.provider;
    m.status = result.status;
    if (result.error) m.error = result.error;
    m.createdAt = new Date().toISOString();
  }

  updateStore((data) => {
    data.sessions.push(session);
    data.alerts.push(...alerts);
    data.messages.push(...messages);
  });
  return Response.json({ session, alerts, messages }, { status: 201 });
}

export const GET = withStore(handleGET);
export const POST = withStore(handlePOST);
