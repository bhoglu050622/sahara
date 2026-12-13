import "server-only";
import { CAST, CALM_CHECKIN_SECONDS } from "@/v4/contracts";
import { publishEvent } from "@/v4/runtime/bus";
import {
  classifyUtterance,
  reduceSandboxState,
  pickFallbackReply,
} from "../../../public/app/v4-safety-machine.mjs";
import { geminiSandboxReply } from "./gemini-sandbox-reply";
import type { SandboxInterruptBody } from "./interrupt-schema";

function langKey(lang: SandboxInterruptBody["lang"]): "en" | "hi" | "pa" {
  if (lang === "pa-IN") return "pa";
  if (lang === "en-IN") return "en";
  return "hi";
}

export type SandboxInterruptResult = {
  reply: string;
  mode: "live" | "offline-fallback";
  intent: string;
  nextState: string;
  calmSeconds: number | null;
  eventIds: string[];
};

export async function handleSandboxInterrupt(body: SandboxInterruptBody): Promise<SandboxInterruptResult> {
  const { intent } = classifyUtterance(body.utterance);
  const reduced = reduceSandboxState(body.state ?? "exercising", {
    intent,
    utterance: body.utterance,
  });

  const lk = langKey(body.lang);
  let reply = pickFallbackReply(reduced.replyKey, lk);
  let mode: "live" | "offline-fallback" = "offline-fallback";

  const gemini = await geminiSandboxReply(body.utterance, body.lang);
  if (gemini) {
    reply = gemini;
    mode = "live";
  }

  const elderId = CAST.elder.id;
  const eventIds: string[] = [];

  const audit = publishEvent({
    type: "guardrail.audit",
    source: "audio_call",
    elderId,
    payload: {
      sandbox: true,
      utterance: body.utterance.slice(0, 200),
      intent,
      channel: body.channel,
      bargeInMs: body.bargeInMs ?? null,
      replyMode: mode,
    },
  });
  eventIds.push(audit.id);

  if (intent === "halt_safety") {
    const stop = publishEvent({
      type: "call.stop9",
      source: "audio_call",
      elderId,
      payload: {
        latencyMs: body.bargeInMs ?? 0,
        channel: "voice",
        sessionId: "sandbox-judge",
      },
    });
    eventIds.push(stop.id);
    const calm = publishEvent({
      type: "call.calm_checkin",
      source: "audio_call",
      elderId,
      payload: {
        sessionId: "sandbox-judge",
        seconds: CALM_CHECKIN_SECONDS,
        reason: "voice_halt",
      },
    });
    eventIds.push(calm.id);
    publishEvent({
      type: "alert.raised",
      source: "system",
      elderId,
      payload: {
        reason: "sandbox_voice_halt",
        detail: "Off-script pain or dizziness phrase in judge sandbox",
      },
    });
    eventIds.push(
      publishEvent({
        type: "whatsapp.queued",
        source: "system",
        elderId,
        payload: {
          to: "rohit",
          text: "Papa ji stopped exercise — pain or dizziness phrase heard on the morning call (sandbox demo).",
        },
      }).id,
    );
    eventIds.push(
      publishEvent({
        type: "whatsapp.queued",
        source: "system",
        elderId,
        payload: {
          to: "dr-neha-mehta",
          text: "Papa ji halted session — voice safety phrase. Calm check running (sandbox demo).",
        },
      }).id,
    );
  }

  return {
    reply,
    mode,
    intent,
    nextState: reduced.state,
    calmSeconds: reduced.calmSecondsLeft,
    eventIds,
  };
}