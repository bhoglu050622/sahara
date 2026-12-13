import type { IvrStage } from "./engine-meta";

export type TelecomStepState = "done" | "active" | "pending" | "skipped" | "halt";

export interface TelecomStep {
  id: IvrStage;
  label: string;
  state: TelecomStepState;
}

const STEPS: { id: IvrStage; label: string }[] = [
  { id: "ringing", label: "RINGING" },
  { id: "answered", label: "ANSWERED" },
  { id: "gather", label: "GATHER" },
  { id: "safety_halt", label: "SAFETY HALT" },
  { id: "hangup", label: "HANGUP" },
  { id: "wa_dispatch", label: "WA DISPATCH" },
];

/**
 * SAFETY HALT is a branch, not a step every call passes through: it only lights
 * up when a red flag actually stopped the call, otherwise it reads as skipped.
 */
export function telecomSteps(
  stage: IvrStage,
  opts: { dispatching?: boolean; halted?: boolean; gatherTag?: string } = {},
): TelecomStep[] {
  const halted = opts.halted || stage === "safety_halt";
  const active: IvrStage = opts.dispatching ? "wa_dispatch" : stage;
  const order = STEPS.map((s) => s.id);
  const idx = order.indexOf(active);
  return STEPS.filter((s) => s.id !== "wa_dispatch" || opts.dispatching).map((s) => {
    const si = order.indexOf(s.id);
    let state: TelecomStepState;
    if (s.id === "safety_halt" && !halted) state = idx > si ? "skipped" : "pending";
    else if (s.id === "safety_halt" && halted) state = "halt";
    else if (si < idx) state = "done";
    else if (si === idx) state = "active";
    else state = "pending";
    const label = s.id === "gather" && opts.gatherTag ? `${s.label} (${opts.gatherTag})` : s.label;
    return { ...s, label, state };
  });
}
