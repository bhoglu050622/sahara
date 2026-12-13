"use client";

import { Mic, OctagonPause } from "lucide-react";
import { PressSpring } from "@/components/ui/motion-primitives";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

const PAIN_HI = { kam: "कम", thoda: "थोड़ा", bahut: "बहुत" } as const;

type PainLevel = keyof typeof PAIN_HI;

export function SessionControls({
  className,
  onPain,
  onRepeat,
  onPause,
}: {
  className?: string;
  onPain: (level: PainLevel) => void;
  onRepeat: () => void;
  onPause: () => void;
}) {
  const { pick } = useI18n();

  const painLevels: { id: PainLevel; tone: string; selectedTone: string }[] = [
    { id: "kam", tone: "border-neem bg-neem-50 text-neem-700 hover:bg-neem-50/80", selectedTone: "ring-2 ring-neem" },
    { id: "thoda", tone: "border-dhoop bg-dhoop-100 text-ink hover:bg-dhoop-100/80", selectedTone: "ring-2 ring-dhoop" },
    { id: "bahut", tone: "border-laal bg-laal-50 text-laal-dark hover:bg-laal-50/80", selectedTone: "ring-2 ring-laal" },
  ];

  return (
    <div className={cn("min-w-0 space-y-4", className)}>
      <div>
        <p className="mb-2 text-elder font-semibold text-ink" id="pain-prompt">
          {pick("How does it feel?", "कैसा लग रहा है?")}
        </p>
        <div className="grid min-w-0 grid-cols-3 gap-2" role="group" aria-labelledby="pain-prompt">
          {painLevels.map((p) => (
            <PressSpring
              key={p.id}
              type="button"
              onClick={() => onPain(p.id)}
              className={cn(
                "flex min-h-16 min-w-0 flex-col items-center justify-center rounded-btn border px-1 text-elder font-semibold transition-colors focus-visible:outline focus-visible:outline-[5px] focus-visible:outline-terracotta focus-visible:outline-offset-[3px]",
                p.tone,
              )}
            >
              <span lang="hi">{PAIN_HI[p.id]}</span>
              <span lang="en" className="sr-only">
                {" "}
                · {p.id}
              </span>
            </PressSpring>
          ))}
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-2">
        <PressSpring
          type="button"
          onClick={onRepeat}
          className="flex min-h-14 min-w-0 items-center justify-center gap-2 rounded-btn border border-rule bg-sheet px-3 text-elder font-semibold text-ink shadow-[0_1px_0_rgba(28,24,19,.04)] hover:bg-paper-2 focus-visible:outline focus-visible:outline-[5px] focus-visible:outline-terracotta focus-visible:outline-offset-[3px]"
        >
          <Mic className="size-5 shrink-0 text-terracotta" aria-hidden />
          <span lang="hi">{pick("Repeat voice", "आवाज़ दोहराएँ")}</span>
        </PressSpring>
        <PressSpring
          type="button"
          onClick={onPause}
          className="flex min-h-14 min-w-0 items-center justify-center gap-2 rounded-btn border border-rule bg-paper-2 px-3 text-elder font-semibold text-ink hover:bg-paper focus-visible:outline focus-visible:outline-[5px] focus-visible:outline-terracotta focus-visible:outline-offset-[3px]"
        >
          <OctagonPause className="size-5 shrink-0 text-ink-2" aria-hidden />
          <span lang="hi">{pick("Pause", "रोकें")}</span>
        </PressSpring>
      </div>
    </div>
  );
}