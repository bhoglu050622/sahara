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
              "min-h-12 shrink-0 rounded-full border px-4 text-[13px] font-semibold leading-[18px] transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--st-terracotta,#D95D39)] focus-visible:ring-offset-2",
              selected
                ? "border-[var(--st-terracotta,#D95D39)] bg-[var(--st-terracotta-soft,#FFEDE8)] text-[var(--st-terracotta-deep,#B34120)]"
                : "border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] text-[var(--st-grey,#5E5850)] hover:border-[var(--st-terracotta,#D95D39)] hover:text-[var(--st-ink,#1A1917)]",
            )}
          >
            {tab.label} ({tab.count})
          </PressSpring>
        );
      })}
    </div>
  );
}