"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";

export function HowThisWorks({
  children,
  className,
  defaultOpen = false,
}: {
  children: React.ReactNode;
  className?: string;
  defaultOpen?: boolean;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={cn("rounded-md border border-rule bg-sheet", className)}>
      <button
        type="button"
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-small font-semibold text-ink"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <span>{t("debug.howThisWorks")}</span>
        {open ? <ChevronUp className="size-4 shrink-0" aria-hidden /> : <ChevronDown className="size-4 shrink-0" aria-hidden />}
      </button>
      {open ? <div className="border-t border-rule px-3 py-3 text-small text-ink-2">{children}</div> : null}
    </div>
  );
}