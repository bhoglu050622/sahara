"use client";

import { Languages, Phone, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { icon: Languages, label: "14 Indian languages" },
  { icon: Phone, label: "Works on any keypad phone" },
  { icon: Shield, label: "0 video bytes sent to cloud" },
] as const;

export function TrustBar({ className }: { className?: string }) {
  return (
    <ul
      className={cn(
        "mt-6 flex flex-col gap-2 border-t border-ink/10 pt-5 text-caption text-ink-2 sm:flex-row sm:flex-wrap sm:gap-x-6 sm:gap-y-2",
        className,
      )}
      aria-label="Product highlights"
    >
      {ITEMS.map(({ icon: Icon, label }) => (
        <li key={label} className="flex items-center gap-2">
          <Icon className="size-4 shrink-0 text-neem-700" aria-hidden />
          <span>{label}</span>
        </li>
      ))}
    </ul>
  );
}