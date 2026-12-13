import type { Carrier, FlowInput, FlowOutput } from "@/v3/contracts";
import { renderPrompt } from "@/v3/domain/prompts";
import { emit } from "@/v3/core/events";
import { getRepo, withV3Store } from "@/v3/core/repo";
import { deliverInput } from "@/v3/telephony/deliver";
import { loadFlowState } from "@/v3/telephony/persist";
import { startCall } from "@/v3/telephony/start";

function greetOutput(callId: string, carrier: Carrier): FlowOutput {
  const state = loadFlowState(callId);
  if (!state) throw new Error("missing flow state for call");
  emit(callId, carrier, { kind: "call.answered" });
  withV3Store((data) => {
    const c = data.calls?.find((x) => x.id === callId);
    if (c && c.phase === "ringing") c.phase = "in_session";
  });
  return {
    next: state,
    say: [
      { promptId: "v3.greet", text: renderPrompt("v3.greet", state.plan.lang) },
      { promptId: "v3.ready", text: renderPrompt("v3.ready", state.plan.lang) },
    ],
    expect: state.expect,
    events: [],
    timers: [],
    hangup: false,
  };
}

/** Start or attach a live gateway call to the v3 flow brain (events emitted inside deliver/start). */
export async function startGatewayCall(input: {
  elderId: string;
  carrier: Carrier;
  providerCallSid?: string;
  callId?: string;
}): Promise<{ callId: string; output: FlowOutput }> {
  const { elderId, carrier, providerCallSid, callId } = input;

  if (callId && getRepo().call(callId) && loadFlowState(callId)) {
    return { callId, output: greetOutput(callId, carrier) };
  }
  if (callId) {
    // The phone leg already exists: calls placed via /api/calls (Vobiz) get their callId from the legacy
    // call-attempt path, so no v3 call record exists yet. Register it under the SAME callId (dial:false never
    // places a second call) instead of answering 422 "unknown call", which made the gateway hang up.
    await startCall(elderId, "manual", carrier, providerCallSid, { dial: false, callId });
    return { callId, output: greetOutput(callId, carrier) };
  }

  const started = await startCall(elderId, "manual", carrier, providerCallSid, { dial: false });
  if (!started.output) throw new Error("startCall missing output");
  emit(started.callId, carrier, { kind: "call.answered" });
  withV3Store((data) => {
    const c = data.calls?.find((x) => x.id === started.callId);
    if (c && c.phase === "ringing") c.phase = "in_session";
  });
  return { callId: started.callId, output: started.output };
}

export async function inputGatewayCall(
  callId: string,
  input: FlowInput,
  carrier: Carrier,
  elderId?: string,
): Promise<FlowOutput> {
  // Self-heal: if this call was never registered (or its state was lost), bootstrap it from elderId first.
  if (elderId && !getRepo().call(callId) && !loadFlowState(callId)) {
    await startGatewayCall({ elderId, carrier, callId });
  }
  return deliverInput(callId, input, carrier);
}