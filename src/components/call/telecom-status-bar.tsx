import { cn } from "@/lib/utils";
import type { IvrStage } from "@/lib/conversation/engine-meta";
import { telecomSteps } from "@/lib/conversation/telecom-steps";

export function TelecomStatusBar({ stage, dispatching, halted }: { stage: IvrStage; dispatching?: boolean; halted?: boolean }) {
  const steps = telecomSteps(stage, { dispatching, halted });
  return (
    <div
      className="overflow-x-auto rounded-xl bg-slate-900/90 p-2 text-xs font-semibold tracking-wide text-white [-webkit-overflow-scrolling:touch]"
      aria-label="Call status"
    >
      <div className="flex min-w-max flex-nowrap items-center gap-1">
      {steps.map((s, i) => (
        <span key={s.id} className="flex items-center gap-1">
          {i > 0 && <span className="text-white/40" aria-hidden>→</span>}
          <span
            data-state={s.state}
            className={cn(
              "rounded-md px-2 py-1 transition-colors duration-300",
              s.state === "done" && "bg-emerald-600 text-white",
              s.state === "active" && "bg-emerald-400 text-slate-950 ring-2 ring-emerald-200",
              s.state === "halt" && "animate-pulse bg-red-500 text-white",
              s.state === "pending" && "bg-white/10 text-white/70",
              s.state === "skipped" && "bg-white/5 text-white/45 line-through decoration-white/40",
            )}
          >
            {s.label}
          </span>
        </span>
      ))}
      </div>
    </div>
  );
}
