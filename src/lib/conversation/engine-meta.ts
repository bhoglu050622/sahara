import type { EngineEvent, EngineState, StepResult } from "./engine";

export type IvrStage = "ringing" | "answered" | "gather" | "safety_halt" | "hangup" | "wa_dispatch";

export interface StepMeta {
  ivrStage: IvrStage;
  matchedIntent?: string;
  confidence?: number;
  misheardStrike?: number;
  keypadFallback?: boolean;
  redFlag?: string;
}

export function inferStepMeta(
  before: EngineState,
  after: EngineState,
  event: EngineEvent,
  confidence?: number,
): StepMeta {
  let ivrStage: IvrStage = "gather";
  if (after.redFlag && !before.redFlag) ivrStage = "safety_halt";
  else if (after.ended) ivrStage = after.redFlag ? "safety_halt" : "hangup";

  const meta: StepMeta = { ivrStage, confidence };
  if (after.keypadMode && !before.keypadMode) meta.keypadFallback = true;
  if (after.misheard > before.misheard) meta.misheardStrike = after.misheard;
  if (after.redFlag) meta.redFlag = after.redFlag.category;

  if (event.type === "utterance" || event.type === "keypad") {
    const expect = before.awaiting;
    if (expect === "consent") meta.matchedIntent = after.awaiting === "pain_before" ? "yes" : after.awaiting === "reschedule" ? "no" : "consent";
    else if (expect === "pain_before") meta.matchedIntent = `pain:${after.painBefore ?? "?"}`;
    else if (expect === "feedback") meta.matchedIntent = after.redFlag ? "red_flag" : "feedback:ok";
    else if (expect === "pain_after") meta.matchedIntent = `pain_after:${after.painAfter ?? "?"}`;
    else if (expect === "confirm_tomorrow") meta.matchedIntent = after.tomorrowConfirmed ? "tomorrow:yes" : "tomorrow:no";
    else if (expect === "reschedule") meta.matchedIntent = after.status === "rescheduled" ? "reschedule:yes" : "reschedule:no";
    if (event.type === "keypad") meta.matchedIntent = `dtmf:${event.key}`;
  }
  if (event.type === "start") meta.ivrStage = "answered";
  if (event.type === "silence") meta.matchedIntent = `silence:${after.silences}`;
  return meta;
}

export function stepWithMeta(state: EngineState, event: EngineEvent, stepFn: typeof import("./engine").step): StepResult & { meta: StepMeta } {
  const before = state;
  const res = stepFn(state, event);
  const meta = inferStepMeta(before, res.state, event, event.type === "utterance" ? event.confidence : undefined);
  return { ...res, meta };
}