import type { CallEvent, UiLang, WaKind } from "@/v3/contracts";
import { queueFamilyMessage } from "@/v3/messaging/delivery";
import { elderById, clinicianWhatsappForElder, raiseUrgentAlert } from "@/v3/messaging/alerts";
import { updateStore, readStore } from "@/lib/server/store";
import type { WaFill } from "@/v3/messaging/wa-templates";

function familyLang(elderId: string): UiLang {
  const ext = readStore().elderExt?.[elderId];
  const l = ext?.callLang ?? "hi";
  return l === "en" ? "en" : "hi";
}

function sessionIdForCall(callId: string): string | null {
  const call = readStore().calls?.find((c) => c.id === callId);
  return call?.legacySessionId ?? null;
}

function sendToFamily(
  e: CallEvent,
  waKind: WaKind,
  opts: { fill?: WaFill; urgent?: boolean } = {},
) {
  const elder = elderById(e.elderId);
  if (!elder) return;
  const lang = familyLang(e.elderId);
  queueFamilyMessage({
    elderId: e.elderId,
    callId: e.callId,
    sessionId: sessionIdForCall(e.callId),
    to: elder.familyWhatsapp,
    toName: elder.familyName,
    waKind,
    lang,
    fill: { at: e.at, callTime: elder.callTime, ...opts.fill },
    urgent: opts.urgent,
  });
}

function sendToClinician(e: CallEvent, waKind: WaKind, fill?: WaFill) {
  const wa = clinicianWhatsappForElder(e.elderId);
  if (!wa) return;
  const ext = readStore().elderExt?.[e.elderId];
  const program = readStore().programs?.find((p) => p.id === ext?.programId);
  const clinician = readStore().clinicians?.find((c) => c.id === program?.clinicianId);
  queueFamilyMessage({
    elderId: e.elderId,
    callId: e.callId,
    sessionId: sessionIdForCall(e.callId),
    to: wa,
    toName: clinician?.name ?? "Dr. Neha Mehta",
    waKind,
    lang: "en",
    fill: { at: e.at, ...fill },
  });
}

async function handleCallEvent(e: CallEvent): Promise<void> {
  const data = e.data ?? {};
  switch (e.kind) {
    case "call.answered":
      sendToFamily(e, "answered");
      break;
    case "stop.keypad":
    case "stop.voice":
      sendToFamily(e, "stop");
      break;
    case "calm.result": {
      const result = String(data.result ?? "");
      if (result === "fine" || result === "ok" || result === "1") {
        sendToFamily(e, "calm_ok");
      } else if (result === "not_fine" || result === "2") {
        sendToFamily(e, "calm_not_ok", { urgent: true });
        const elder = elderById(e.elderId);
        if (elder) {
          await raiseUrgentAlert(elder, {
            callId: e.callId,
            sessionId: sessionIdForCall(e.callId),
            reason: "Calm check: not okay",
            quote: "pressed 2",
            category: "calm_not_ok",
          });
        }
      }
      break;
    }
    case "redflag.detected": {
      const quote = String(data.quote ?? data.text ?? "chest pain");
      sendToFamily(e, "red_flag", { fill: { quote }, urgent: true });
      const elder = elderById(e.elderId);
      if (elder) {
        await raiseUrgentAlert(elder, {
          callId: e.callId,
          sessionId: sessionIdForCall(e.callId),
          reason: "Red flag heard",
          quote,
          category: String(data.category ?? "chest"),
        });
      }
      break;
    }
    case "mood.signal": {
      const energy = String(data.energy ?? "");
      if (energy === "low" || data.mood === "low" || data.rest === true) {
        sendToFamily(e, "rest");
      }
      break;
    }
    case "call.ended": {
      if (data.partial === true || data.status === "partial") {
        const done = Number(data.exercisesDone ?? 2);
        const total = Number(data.exercisesTotal ?? 3);
        sendToFamily(e, "partial", { fill: { done, total } });
      } else if (data.stopReason === "tired_rest" || data.rest === true) {
        sendToFamily(e, "rest");
      } else if (data.summary === true) {
        const minutes = Number(data.minutes ?? 7);
        sendToFamily(e, "summary", { fill: { minutes, done: 3, total: 3 } });
      }
      break;
    }
    case "call.no_answer": {
      const attempt = Number(data.attempt ?? data.retry ?? 1);
      if (attempt >= 2) sendToFamily(e, "missed_final");
      else sendToFamily(e, "missed");
      break;
    }
    case "pain.scored": {
      const score = Number(data.score ?? data.pain ?? 0);
      const week = Number(data.week ?? readStore().programs?.find((p) => p.elderId === e.elderId)?.week ?? 3);
      if (score >= 5) {
        sendToFamily(e, "pain_cancel", { fill: { week }, urgent: true });
        sendToClinician(e, "pain_cancel", { week });
      } else if (score >= 4) {
        sendToFamily(e, "pain_slow", { fill: { week } });
        sendToClinician(e, "physio_report", { week });
      }
      break;
    }
    case "medicine.ack": {
      if (data.taken === false || data.taken === "false") {
        sendToFamily(e, "medicine_missed");
      }
      break;
    }
    case "plan.adjusted": {
      if (String(data.code ?? "") === "early_warning" || data.earlyWarning === true) {
        sendToClinician(e, "early_warning");
      }
      break;
    }
    case "voicenote.played": {
      const noteId = String(data.voiceNoteId ?? data.noteId ?? "");
      if (!noteId) break;
      updateStore((store) => {
        const note = store.voiceNotes?.find((n) => n.id === noteId);
        if (note) note.playedAt = e.at;
      });
      break;
    }
    default:
      break;
  }
}

/** Never throws; never blocks the telephony path. */
export async function onCallEvent(e: CallEvent): Promise<void> {
  setImmediate(() => {
    void handleCallEvent(e).catch(() => undefined);
  });
}

/** Test helper: await async handler. */
export async function handleCallEventForTests(e: CallEvent): Promise<void> {
  await handleCallEvent(e);
}

export function flushMessagingQueue(): Promise<void> {
  return new Promise((resolve) => {
    setImmediate(() => setImmediate(resolve));
  });
}