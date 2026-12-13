import { telecomSteps, type TelecomStep } from "@/lib/conversation/telecom-steps";
import type { IvrStage } from "@/lib/conversation/engine-meta";
import { getSaharaEnv } from "@/lib/env";

const LOCALE = "hi";

export type ExotelIvrStep =
  | "greeting"
  | "gather_gate"
  | "gather_health_q1"
  | "gather_health_q2"
  | "move1_plays"
  | "gather_move1"
  | "move2_plays"
  | "gather_move2"
  | "complete"
  | "halted"
  | "done";

export interface ExotelIvrSession {
  callSid: string;
  elderId: string;
  step: ExotelIvrStep;
  awaitingDigits: boolean;
  ended: boolean;
  halted: boolean;
  dispatching: boolean;
}

/** Documented happy-path clip ids (subset) for acceptance / runbook. */
export const EXOTEL_IVR_CLIP_SEQUENCE_HAPPY = [
  "greeting.open",
  "keypad.yesno",
  "question.gate_q1.short",
  "question.gate_q2.short",
  "exercise.intro",
  "count.tick",
  "keypad.pain",
  "session.complete",
] as const;

const sessions = new Map<string, ExotelIvrSession>();

export function clearExotelIvrSessionsForTests(): void {
  sessions.clear();
}

/** Fri GO/NO-GO (C1a): when GO, Exotel keypad IVR is not used. */
export function vobizFinaleGo(): boolean {
  const raw = (process.env.SAHARA_VOBIZ_FINALE_GO ?? "").trim().toLowerCase();
  return raw === "go" || raw === "true" || raw === "1";
}

/** Webhook + state machine (works in demo for tests). */
export function exotelIvrWebhookActive(): boolean {
  if (vobizFinaleGo()) return false;
  if ((process.env.SAHARA_EXOTEL_IVR_FALLBACK ?? "").trim().toLowerCase() === "off") return false;
  return true;
}

/** Live outbound telephony via Exotel connect.json when Vobiz NO-GO. */
export function exotelIvrFallbackEnabled(): boolean {
  return exotelIvrWebhookActive() && getSaharaEnv().mode === "live";
}

/** Prototype strip at rung L0 when Vobiz did not pass GO. */
export function exotelIvrStageChipActive(): boolean {
  return exotelIvrWebhookActive();
}

export function exotelIvrSkippedReason(): string | null {
  if (vobizFinaleGo()) return "vobiz_finale_go";
  if (!exotelIvrWebhookActive()) return "exotel_ivr_disabled";
  return null;
}

export function initialExotelIvrSession(input: { callSid: string; elderId: string }): ExotelIvrSession {
  const session: ExotelIvrSession = {
    callSid: input.callSid,
    elderId: input.elderId,
    step: "greeting",
    awaitingDigits: false,
    ended: false,
    halted: false,
    dispatching: false,
  };
  sessions.set(input.callSid, session);
  return session;
}

export function getExotelIvrSession(callSid: string): ExotelIvrSession | undefined {
  return sessions.get(callSid);
}

export function clipMediaUrl(promptId: string, webBase: string): string {
  const base = webBase.replace(/\/$/, "");
  return `${base}/clips/${LOCALE}/${promptId}.mp3`;
}

export function playbackClipsForStep(step: ExotelIvrStep): string[] {
  switch (step) {
    case "greeting":
      return ["greeting.open"];
    case "gather_gate":
      return ["keypad.yesno"];
    case "gather_health_q1":
      return ["question.gate_q1.short"];
    case "gather_health_q2":
      return ["question.gate_q2.short"];
    case "move1_plays":
    case "move2_plays":
      return ["exercise.intro", "count.tick", "count.tick", "count.tick"];
    case "gather_move1":
    case "gather_move2":
      return ["keypad.pain"];
    case "complete":
      return ["session.complete"];
    case "halted":
      return ["gentle.user_stop"];
    default:
      return [];
  }
}

export function exotelIvrTelecomStage(step: ExotelIvrStep): IvrStage {
  if (step === "greeting") return "answered";
  if (step === "halted") return "safety_halt";
  if (step === "done") return "hangup";
  if (step.startsWith("gather_")) return "gather";
  return "gather";
}

export function telecomStepsForExotel(session: ExotelIvrSession): TelecomStep[] {
  const stage = session.dispatching ? "wa_dispatch" : exotelIvrTelecomStage(session.step);
  return telecomSteps(stage, {
    halted: session.halted,
    dispatching: session.dispatching,
    gatherTag: session.awaitingDigits ? "DTMF" : undefined,
  });
}

type AlertBody = {
  elderId: string;
  severity: "urgent" | "info";
  reason: string;
  quote?: string;
  category?: string;
  sessionId?: string;
};

export type AlertPoster = (body: AlertBody) => Promise<void>;

async function defaultAlertPoster(body: AlertBody): Promise<void> {
  const token = (process.env.SAHARA_ADMIN_TOKEN ?? "").trim();
  if (!token) {
    console.info("[sahara] exotel-ivr alert (no SAHARA_ADMIN_TOKEN):", body);
    return;
  }
  const web = (process.env.SAHARA_WEB_URL ?? process.env.WEB_INTERNAL_URL ?? "http://127.0.0.1:44320").replace(/\/$/, "");
  const res = await fetch(`${web}/api/internal/alerts`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-sahara-admin-token": token },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`exotel-ivr alert ${res.status}: ${text.slice(0, 200)}`);
  }
}

let alertPoster: AlertPoster = defaultAlertPoster;

export function setExotelIvrAlertPosterForTests(poster: AlertPoster | null): void {
  alertPoster = poster ?? defaultAlertPoster;
}

function saveSession(session: ExotelIvrSession): ExotelIvrSession {
  sessions.set(session.callSid, session);
  return session;
}

function nextAfterGate(digit: string, session: ExotelIvrSession): ExotelIvrSession {
  if (digit === "2") {
    return saveSession({
      ...session,
      step: "done",
      awaitingDigits: false,
      ended: true,
    });
  }
  return saveSession({
    ...session,
    step: "gather_health_q1",
    awaitingDigits: true,
  });
}

function nextAfterHealth(digit: string, session: ExotelIvrSession, nextStep: ExotelIvrStep): ExotelIvrSession {
  if (digit === "2") {
    return saveSession({
      ...session,
      step: "done",
      awaitingDigits: false,
      ended: true,
    });
  }
  return saveSession({
    ...session,
    step: nextStep,
    awaitingDigits: false,
  });
}

export async function handleExotelDtmfDuringGather(
  session: ExotelIvrSession,
  digit: string,
  postAlert: AlertPoster = alertPoster,
): Promise<{ session: ExotelIvrSession; halted: boolean; clips: string[] }> {
  if (digit === "9" || digit === "2") {
    const urgent = digit === "2";
    await postAlert({
      elderId: session.elderId,
      severity: urgent ? "urgent" : "info",
      reason: urgent ? "Keypad 2 — dard / pain during exercise (Exotel IVR)" : "Keypad 9 — rukna / stop (Exotel IVR)",
      quote: urgent ? "Keypad: 2 (dard)" : "Keypad: 9 (rukna)",
      category: urgent ? "keypad_pain" : "user_stop",
      sessionId: session.callSid,
    });
    const updated = saveSession({
      ...session,
      step: "halted",
      awaitingDigits: false,
      ended: true,
      halted: true,
      dispatching: urgent,
    });
    return { session: updated, halted: true, clips: playbackClipsForStep("halted") };
  }

  if (session.step === "gather_gate") {
    return { session: nextAfterGate(digit, session), halted: false, clips: [] };
  }
  if (session.step === "gather_health_q1") {
    const s = nextAfterHealth(digit, session, "gather_health_q2");
    return {
      session: saveSession({ ...s, awaitingDigits: true }),
      halted: false,
      clips: [],
    };
  }
  if (session.step === "gather_health_q2") {
    const s = nextAfterHealth(digit, session, "move1_plays");
    return { session: s, halted: false, clips: playbackClipsForStep("move1_plays") };
  }

  return { session, halted: false, clips: [] };
}

export async function advanceExotelIvr(
  session: ExotelIvrSession,
  digits?: string,
): Promise<{ session: ExotelIvrSession; clips: string[] }> {
  if (session.ended) return { session, clips: [] };

  if (session.awaitingDigits && digits !== undefined) {
    const handled = await handleExotelDtmfDuringGather(session, digits);
    if (handled.halted) return { session: handled.session, clips: handled.clips };
    session = handled.session;
    if (session.ended) return { session, clips: [] };
    if (session.awaitingDigits) return { session, clips: playbackClipsForStep(session.step) };
  }

  switch (session.step) {
    case "greeting":
      return {
        session: saveSession({ ...session, step: "gather_gate", awaitingDigits: true }),
        clips: playbackClipsForStep("gather_gate"),
      };
    case "gather_gate":
    case "gather_health_q1":
    case "gather_health_q2":
      return { session, clips: playbackClipsForStep(session.step) };
    case "move1_plays":
      return {
        session: saveSession({ ...session, step: "gather_move1", awaitingDigits: true }),
        clips: playbackClipsForStep("move1_plays"),
      };
    case "gather_move1":
      return { session, clips: playbackClipsForStep("gather_move1") };
    case "move2_plays":
      return {
        session: saveSession({ ...session, step: "gather_move2", awaitingDigits: true }),
        clips: playbackClipsForStep("move2_plays"),
      };
    case "gather_move2":
      return { session, clips: playbackClipsForStep("gather_move2") };
    case "complete":
      return {
        session: saveSession({ ...session, step: "done", ended: true, awaitingDigits: false }),
        clips: playbackClipsForStep("complete"),
      };
    case "halted":
      return {
        session: saveSession({ ...session, step: "done", ended: true }),
        clips: playbackClipsForStep("halted"),
      };
    default:
      return { session, clips: [] };
  }
}

/** After move gather with digit 1 (theek / continue) — advance to next segment. */
export async function advanceExotelIvrAfterMoveOk(session: ExotelIvrSession, digits: string): Promise<ExotelIvrSession> {
  if (digits === "9" || digits === "2") {
    return (await handleExotelDtmfDuringGather(session, digits)).session;
  }
  if (session.step === "gather_move1") {
    const s = saveSession({ ...session, step: "move2_plays", awaitingDigits: false });
    await advanceExotelIvr(s, undefined);
    return getExotelIvrSession(session.callSid)!;
  }
  if (session.step === "gather_move2") {
    const s = saveSession({ ...session, step: "complete", awaitingDigits: false });
    await advanceExotelIvr(s, undefined);
    return getExotelIvrSession(session.callSid)!;
  }
  return session;
}

function escapeXml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function buildExotelIvrExoml(input: {
  webBase: string;
  actionUrl: string;
  session: ExotelIvrSession;
  clips: string[];
  gather?: { numDigits: number; timeout?: number };
}): string {
  const plays = input.clips
    .map((id) => `  <Play>${escapeXml(clipMediaUrl(id, input.webBase))}</Play>`)
    .join("\n");
  let gather = "";
  if (input.gather && input.session.awaitingDigits) {
    gather = `
  <Gather action="${escapeXml(input.actionUrl)}" numDigits="${input.gather.numDigits}" timeout="${input.gather.timeout ?? 12}" finishOnKey="#">
${plays}
  </Gather>`;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n${gather}\n  <Redirect method="POST">${escapeXml(input.actionUrl)}</Redirect>\n</Response>`;
  }
  const hangup = input.session.ended ? "\n  <Hangup/>" : "";
  const redirect =
    !input.session.ended && !input.session.awaitingDigits
      ? `\n  <Redirect method="POST">${escapeXml(input.actionUrl)}</Redirect>`
      : "";
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Response>\n${plays}${redirect}${hangup}\n</Response>`;
}

export function parseExotelCustomField(raw: string | undefined): { elderId?: string } {
  if (!raw?.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as { elderId?: string };
    return { elderId: parsed.elderId };
  } catch {
    return {};
  }
}

export async function processExotelIvrWebhook(
  form: Record<string, string>,
  webBase: string,
): Promise<{ xml: string; skipped?: string }> {
  const skipped = exotelIvrSkippedReason();
  if (skipped) {
    console.info(`[sahara] exotel-ivr skipped: ${skipped}`);
    return {
      skipped,
      xml: `<?xml version="1.0" encoding="UTF-8"?><Response><Say language="hi-IN">Exotel keypad fallback is off.</Say><Hangup/></Response>`,
    };
  }

  const callSid = form.CallSid || form.call_sid || `exotel-${Date.now()}`;
  const digits = (form.Digits ?? form.digits ?? "").trim();
  const custom = parseExotelCustomField(form.CustomField ?? form.custom_field);
  const elderId = custom.elderId ?? form.elderId ?? "unknown-elder";

  let session = getExotelIvrSession(callSid);
  if (!session) session = initialExotelIvrSession({ callSid, elderId });

  const actionUrl = `${webBase.replace(/\/$/, "")}/api/webhooks/exotel?callSid=${encodeURIComponent(callSid)}&elderId=${encodeURIComponent(session.elderId)}`;

  if (session.awaitingDigits && digits) {
    if (session.step === "gather_move1" || session.step === "gather_move2") {
      if (digits === "1") {
        session = await advanceExotelIvrAfterMoveOk(session, digits);
      } else {
        const halt = await handleExotelDtmfDuringGather(session, digits);
        session = halt.session;
        const xml = buildExotelIvrExoml({
          webBase,
          actionUrl,
          session,
          clips: halt.clips,
        });
        return { xml };
      }
    } else {
      const advanced = await advanceExotelIvr(session, digits);
      session = advanced.session;
      if (!session.ended && session.step === "gather_health_q2" && digits === "1") {
        const plays = await advanceExotelIvr(session, undefined);
        session = plays.session;
      }
      if (!session.ended && session.step === "move1_plays") {
        const plays = await advanceExotelIvr(session, undefined);
        session = plays.session;
      }
      if (!session.ended && session.step === "move2_plays") {
        const plays = await advanceExotelIvr(session, undefined);
        session = plays.session;
      }
      if (!session.ended && session.step === "complete") {
        const plays = await advanceExotelIvr(session, undefined);
        session = plays.session;
      }
    }
  } else if (!session.awaitingDigits && !session.ended) {
    const advanced = await advanceExotelIvr(session, undefined);
    session = advanced.session;
    if (session.step === "move1_plays" || session.step === "move2_plays") {
      const again = await advanceExotelIvr(session, undefined);
      session = again.session;
    }
    if (session.step === "complete") {
      const fin = await advanceExotelIvr(session, undefined);
      session = fin.session;
    }
  }

  const clips = playbackClipsForStep(session.step);
  const xml = buildExotelIvrExoml({
    webBase,
    actionUrl,
    session,
    clips: clips.length ? clips : playbackClipsForStep(session.step === "halted" ? "halted" : "greeting"),
    gather: session.awaitingDigits ? { numDigits: 1 } : undefined,
  });

  if (getSaharaEnv().mode === "demo") {
    console.info(`[sahara] exotel-ivr stage=${session.step} clips=${clips.join(",")} digits=${digits || "-"}`);
  }

  return { xml };
}