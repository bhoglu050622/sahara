import { randomUUID } from "node:crypto";
import type { CallRecordV3, Carrier, FlowOutput } from "@/v3/contracts";
import { startFlow } from "@/v3/domain/flow";
import { resolvePlan } from "@/v3/domain/plan";
import { emit } from "@/v3/core/events";
import { getRepo, withV3Store } from "@/v3/core/repo";
import { readStore } from "@/lib/server/store";
import { getElder } from "@/lib/server/elders";
import { dateKey } from "@/lib/dates";
import { EXERCISE_LIBRARY } from "@/v3/programs/library";
import { getAdapter, resolveCarrier } from "@/v3/telephony/adapters";
import { assertPhoneAllowed } from "@/v3/telephony/deliver";
import { bindCallSid, saveFlowState, setPendingGather } from "@/v3/telephony/persist";

export async function startCall(
  elderId: string,
  reason: CallRecordV3["reason"],
  carrier?: Carrier,
  providerCallSid?: string,
  opts: { dial?: boolean; callId?: string } = {},
): Promise<{ callId: string; carrier: Carrier; placed: boolean; output?: FlowOutput }> {
  const chosen = resolveCarrier(carrier);
  // Bootstrapping an already-connected phone leg (opts.callId + dial:false) never dials, so the allow-list
  // was already enforced when the call was placed.
  const bootstrapping = !!opts.callId && opts.dial === false;
  if (chosen !== "fake" && chosen !== "browser" && !bootstrapping) assertPhoneAllowed(elderId);

  const store = readStore();
  const elder = getElder(store, elderId);
  if (!elder) throw new Error("elder not found");
  const ext =
    readStore().elderExt?.[elderId] ?? {
      elderId,
      phoneType: "keypad",
      callLang: "hi",
      callDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      screening: { heart: false, fall: false, joint: false },
      observes: [],
      medicines: [],
    };
  const program = ext.programId ? getRepo().program(ext.programId) : undefined;
  const today = dateKey();
  const plan = resolvePlan({
    elder: { id: elderId, name: elder.name },
    ext,
    program,
    library: EXERCISE_LIBRARY,
    history: getRepo().calls().filter((c) => c.elderId === elderId),
    pain: getRepo().painScores().filter((p) => p.elderId === elderId),
    date: today,
  });

  const callId = opts.callId ?? randomUUID();
  const out = startFlow(plan, callId);
  saveFlowState(callId, out.next);
  setPendingGather(callId, out.say[0]?.promptId ?? "greeting", plan.lang);

  withV3Store((data) => {
    data.callPlans!.push(plan);
    const record: CallRecordV3 = {
      id: callId,
      elderId,
      carrier: chosen,
      providerCallSid,
      planId: plan.id,
      phase: "ringing",
      startedAt: new Date().toISOString(),
      reason,
    };
    const existing = data.calls!.findIndex((c) => c.id === callId);
    if (existing >= 0) data.calls![existing] = record;
    else data.calls!.push(record);
  });

  emit(callId, chosen, { kind: "call.ringing" });

  const adapter = getAdapter(chosen);
  let placed = true;
  // dial:false = the phone leg already exists (voice gateway stream); never place a second call.
  if (chosen !== "fake" && opts.dial !== false) {
    const result = await adapter.placeCall({
      elderId,
      to: elder.phone,
      callId,
      planId: plan.id,
    });
    placed = result.placed;
    if (result.providerCallSid) {
      withV3Store((data) => {
        const c = data.calls?.find((x) => x.id === callId);
        if (c) c.providerCallSid = result.providerCallSid;
      });
      if (providerCallSid) bindCallSid(providerCallSid, callId);
      else if (result.providerCallSid) bindCallSid(result.providerCallSid, callId);
    }
  }

  return { callId, carrier: chosen, placed, output: out };
}