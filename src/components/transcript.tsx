"use client";

import { useEffect, useRef } from "react";
import { Hash, Keyboard, Mic, MousePointerClick } from "lucide-react";
import { cn } from "@/lib/utils";
import type { InputVia, TranscriptLine } from "@/lib/types";

const VIA_ICON: Record<InputVia, typeof Mic> = { voice: Mic, typed: Keyboard, tap: MousePointerClick, keypad: Hash };
const VIA_LABEL: Record<InputVia, string> = { voice: "spoken", typed: "typed", tap: "tapped", keypad: "keypad" };

function clock(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function Transcript({
  lines,
  elderLabel = "Elder",
  autoScroll = true,
  className,
  emptyText = "The conversation will appear here. · बातचीत यहाँ दिखेगी।",
}: {
  lines: TranscriptLine[];
  elderLabel?: string;
  autoScroll?: boolean;
  className?: string;
  emptyText?: string;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoScroll) endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [lines.length, autoScroll]);

  if (!lines.length) {
    return <p className={cn("py-8 text-center text-muted-foreground", className)}>{emptyText}</p>;
  }

  return (
    <ol className={cn("space-y-3", className)} aria-live="polite">
      {lines.map((line, i) => {
        if (line.speaker === "system") {
          return (
            <li key={i} className="text-center text-sm text-muted-foreground">
              <span className="rounded-full bg-muted px-3 py-1">{line.text}</span>
            </li>
          );
        }
        const isSahara = line.speaker === "sahara";
        const Icon = line.via ? VIA_ICON[line.via] : null;
        return (
          <li key={i} className={cn("flex animate-in fade-in slide-in-from-bottom-1 duration-300", isSahara ? "justify-start" : "justify-end")}>
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm",
                isSahara ? "rounded-tl-sm bg-secondary text-secondary-foreground" : "rounded-tr-sm bg-primary text-primary-foreground",
              )}
            >
              <div className="mb-0.5 flex items-center gap-2 text-xs font-semibold opacity-80">
                <span>{isSahara ? "Sahara" : elderLabel}</span>
                <span className="font-normal tabular-nums">{clock(line.at)}</span>
                {Icon && (
                  <span className="inline-flex items-center gap-1 font-normal" title={VIA_LABEL[line.via!]}>
                    <Icon className="size-3.5" aria-hidden /> {VIA_LABEL[line.via!]}
                  </span>
                )}
                {typeof line.confidence === "number" && (
                  <span className="font-normal tabular-nums">{Math.round(line.confidence * 100)}%</span>
                )}
              </div>
              {!isSahara && line.intentBadge && (
                <p className={cn("mb-1 text-xs font-semibold", line.intentBadge.includes("red") ? "text-red-200" : "opacity-90")}>
                  {line.intentBadge}
                </p>
              )}
              <p className="text-base leading-relaxed">{line.text}</p>
              {line.alt && line.alt !== line.text && <p className="mt-0.5 text-sm leading-relaxed opacity-75">{line.alt}</p>}
            </div>
          </li>
        );
      })}
      <div ref={endRef} />
    </ol>
  );
}
