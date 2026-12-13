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

  if (callId && getRepo().call(callId)) {
    return { callId, output: greetOutput(callId, carrier) };
  }
  // A media stream for a call we never placed must not trigger a new outbound dial.
  if (callId) throw new Error("unknown call");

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
): Promise<FlowOutput> {
  return deliverInput(callId, input, carrier);
}