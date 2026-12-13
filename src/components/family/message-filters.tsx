"use client";

import { cn } from "@/lib/utils";
import { PressSpring } from "@/components/ui/motion-primitives";

export type MessageFilter = "all" | "update" | "safety" | "reply";

type Tab = { id: MessageFilter; label: string; count: number };

export function MessageFilters({
  value,
  onChange,
  tabs,
  className,
}: {
  value: MessageFilter;
  onChange: (next: MessageFilter) => void;
  tabs: Tab[];
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label="Filter WhatsApp messages"
      className={cn("flex min-w-0 flex-wrap gap-2", className)}
    >
      {tabs.map((tab) => {
        const selected = value === tab.id;
        return (
          <PressSpring
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            id={`wa-tab-${tab.id}`}
            aria-controls="wa-filter-panel"
            onClick={() => onChange(tab.id)}
            className={cn(
              "min-h-11 shrink-0 rounded-pill px-4 text-caption font-semibold transition-colors duration-240",
              "focus-visible:outline-none focus-visible:shadow-focus",
              selected
                ? "bg-wa-header text-white"
                : "border border-rule bg-sheet text-ink-2 hover:border-terracotta/30 hover:text-ink",
            )}
          >
            {tab.label} ({tab.count})
          </PressSpring>
        );
      })}
    </div>
  );
}