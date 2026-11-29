import { cn } from "@/lib/utils";
import type { IvrStage } from "@/lib/conversation/engine-meta";

const STEPS: { id: IvrStage; label: string }[] = [
  { id: "ringing", label: "RINGING" },
  { id: "answered", label: "ANSWERED" },
  { id: "gather", label: "GATHER (hi-IN)" },
  { id: "safety_halt", label: "SAFETY HALT" },
  { id: "hangup", label: "HANGUP" },
  { id: "wa_dispatch", label: "WA DISPATCH" },
];

export function TelecomStatusBar({ stage, dispatching }: { stage: IvrStage; dispatching?: boolean }) {
  const active = dispatching ? "wa_dispatch" : stage;
  const order = ["ringing", "answered", "gather", "safety_halt", "hangup", "wa_dispatch"];
  const idx = order.indexOf(active);

  return (
    <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-900/90 p-2 text-[0.65rem] font-semibold tracking-wide text-white">
      {STEPS.filter((s) => s.id !== "wa_dispatch" || dispatching).map((s, i) => {
        const si = order.indexOf(s.id);
        const on = si <= idx;
        const isHalt = s.id === "safety_halt" && active === "safety_halt";
        return (
          <span key={s.id} className="flex items-center gap-1">
            {i > 0 && <span className="text-white/40">→</span>}
            <span
              className={cn(
                "rounded-md px-2 py-1",
                on && !isHalt && "bg-emerald-500 text-white",
                isHalt && "bg-red-500 text-white animate-pulse",
                !on && "bg-white/10 text-white/60",
              )}
            >
              {s.label}
            </span>
          </span>
        );
      })}
    </div>
  );
}