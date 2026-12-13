import {
  KEYS,
  type Digit,
  type FlowInput,
  type FlowOutput,
} from "@/v3/contracts";
import { trimExotelDigits } from "@/v3/telephony/exotel-util";
import { deliverInput } from "@/v3/telephony/deliver";
import {
  bindCallSid,
  callIdForSid,
  getPendingGather,
  loadFlowState,
  withTelephonySlice,
} from "@/v3/telephony/persist";
import { clipUrl, commonClipUrl } from "@/v3/telephony/clips";
import { startCall } from "@/v3/telephony/start";

export type ExotelGatherJson = {
  gather_prompt: { audio_url: string };
  max_input_digits: number;
  finish_on_key: string;
  input_timeout: number;
  repeat_menu: number;
};

export function buildGatherResponse(step: string, callSid: string): ExotelGatherJson | Response {
  const callId = callIdForSid(callSid);
  if (!callId) return new Response("unknown call", { status: 404 });

  const state = loadFlowState(callId);
  const pending = getPendingGather(callId);
  const lang = state?.plan.lang ?? "hi";

  let audio: string;
  if (step === "calm") {
    audio = commonClipUrl("/clips/common/calm-check.mp3");
  } else if (step === "silence") {
    audio = commonClipUrl("/clips/common/silence-30s.mp3");
  } else if (pending) {
    audio = clipUrl(pending.lang as "hi" | "pa" | "en", pending.promptId);
  } else if (state) {
    const fallbackId = step === "consent" ? "greeting" : step === "stop" ? "stop.keypad" : "greeting";
    audio = clipUrl(lang, fallbackId);
  } else {
    audio = clipUrl("hi", "greeting");
  }

  return {
    gather_prompt: { audio_url: audio },
    max_input_digits: step === "pain" ? 1 : 1,
    finish_on_key: "#",
    input_timeout: 6,
    repeat_menu: 1,
  };
}

export function passthruShould302(out: FlowOutput, digit?: Digit): boolean {
  if (digit === KEYS.STOP) return true;
  if (out.next.phase === "red_flag") return true;
  if (out.next.stopReason === "pain_cancel") return true;
  if (out.next.painScore === 5) return true;
  if (out.next.phase === "calm_check") {
    const ev = out.events.find((e) => e.kind === "calm.result");
    if (ev?.data?.result === "not_fine") return true;
  }
  if (out.hangup && out.next.stopReason) return true;
  return false;
}

export async function handlePassthru(params: {
  step: string;
  callSid: string;
  digits?: string | null;
  callFrom?: string | null;
  customField?: string | null;
}): Promise<Response> {
  let callId = callIdForSid(params.callSid);
  if (!callId && params.step === "start") {
    let elderId = "demo-elder-papa-ji";
    try {
      if (params.customField) {
        const cf = JSON.parse(params.customField) as { elderId?: string };
        if (cf.elderId) elderId = cf.elderId;
      }
    } catch {
      /* ignore */
    }
    const started = await startCall(elderId, "manual", "exotel_ivr", params.callSid);
    callId = started.callId;
    bindCallSid(params.callSid, callId);
    const out = await deliverInput(callId, { type: "answered" }, "exotel_ivr");
    return new Response(null, { status: passthruShould302(out) ? 302 : 200 });
  }

  if (!callId) return new Response(null, { status: 200 });

  if (params.step === "start" && !params.digits) {
    const out = await deliverInput(callId, { type: "answered" }, "exotel_ivr");
    return new Response(null, { status: passthruShould302(out) ? 302 : 200 });
  }

  const digitRaw = trimExotelDigits(params.digits);
  let input: FlowInput;
  if (!digitRaw) {
    input = { type: "timeout" };
  } else if (params.step === "calm") {
    input = { type: "dtmf", digit: digitRaw as Digit };
  } else {
    input = { type: "dtmf", digit: digitRaw as Digit };
  }

  const out = await deliverInput(callId, input, "exotel_ivr");
  return new Response(null, { status: passthruShould302(out, digitRaw as Digit | undefined) ? 302 : 200 });
}

export function recordMissedInbound(from: string): { ok: boolean; status: number } {
  const phone = from.replace(/\s/g, "");
  const today = new Date().toISOString().slice(0, 10);
  let count = 0;
  withTelephonySlice((slice) => {
    const prev = slice.missedCallsToday[phone];
    if (!prev || prev.date !== today) {
      slice.missedCallsToday[phone] = { date: today, count: 1 };
      count = 1;
    } else {
      prev.count += 1;
      count = prev.count;
    }
  });
  if (count > 3) return { ok: false, status: 200 };
  return { ok: true, status: 200 };
}