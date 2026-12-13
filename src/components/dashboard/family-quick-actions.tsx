"use client";

import Link from "next/link";
import { CalendarClock, MessageCircle, Settings } from "lucide-react";
import { motion } from "motion/react";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

const ACTIONS = [
  { href: "/family/schedule", Icon: CalendarClock, en: "Schedule", hi: "समय", subEn: "Morning call time", subHi: "सुबह की कॉल" },
  { href: "/family/whatsapp", Icon: MessageCircle, en: "WhatsApp log", hi: "WhatsApp", subEn: "Every update", subHi: "हर अपडेट" },
  { href: "/family/settings", Icon: Settings, en: "Settings", hi: "सेटिंग", subEn: "Family & alerts", subHi: "परिवार और सूचना" },
] as const;

export function FamilyQuickActions() {
  const { pick } = useI18n();

  return (
    <motion.article
      className="flex h-full flex-col rounded-2xl border border-[#2A2118]/10 bg-white p-5 shadow-sm"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1, duration: 0.4 }}
    >
      <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#1F1812]">
        {pick("Quick actions", "जल्दी काम")}
      </h2>
      <ul className="mt-4 grid gap-2">
        {ACTIONS.map(({ href, Icon, en, hi, subEn, subHi }) => (
          <li key={href}>
            <Link
              href={href}
              className={cn(
                "flex items-center gap-3 rounded-xl border border-[#2A2118]/8 bg-[#F6F0E6]/60 px-3 py-3",
                "transition-colors hover:border-[#0D7C66]/30 hover:bg-[#F0FAF7]",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D7C66]",
              )}
            >
              <span className="flex size-10 items-center justify-center rounded-lg bg-white text-[#C45C3E] ring-1 ring-[#2A2118]/8">
                <Icon className="size-5" aria-hidden />
              </span>
              <span>
                <span className="block font-medium text-[#1F1812]">{pick(en, hi)}</span>
                <span className="block text-xs text-[#6B5C4E]">{pick(subEn, subHi)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </motion.article>
  );
}