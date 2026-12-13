"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { WHATSAPP_MORNING_DONE } from "@/v4/contracts";
import { useI18n } from "@/components/i18n-provider";
import { isLatinMarketingUi } from "@/lib/i18n";
import type { WhatsAppMessage } from "@/lib/types";

function latestFamilyLine(messages: WhatsAppMessage[], en: boolean): string {
  const outbound = [...messages]
    .filter((m) => m.direction !== "inbound")
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const text = outbound[0]?.body?.trim();
  if (text) return text;
  return en ? WHATSAPP_MORNING_DONE.en : WHATSAPP_MORNING_DONE.hi;
}

export function WhatsAppPreviewCard({ messages }: { messages: WhatsAppMessage[] }) {
  const { locale, pick } = useI18n();
  const en = isLatinMarketingUi(locale);
  const preview = latestFamilyLine(messages, en);

  return (
    <motion.article
      className="flex h-full flex-col rounded-2xl border border-[#2A2118]/10 bg-white p-5 shadow-sm"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.06, duration: 0.4 }}
    >
      <motion.h2
        className="flex items-center gap-2 font-[family-name:var(--font-display)] text-lg font-semibold text-[#1F1812]"
        initial={false}
      >
        <Image src="/kit/svg/wa-ticks.svg" alt="" width={22} height={22} aria-hidden className="opacity-80" />
        {pick("Latest family update", "ताज़ा पारिवारिक अपडेट")}
      </motion.h2>
      <p className="mt-1 text-sm text-[#6B5C4E]">
        {pick("On WhatsApp after the morning call", "सुबह की कॉल के बाद WhatsApp पर")}
      </p>

      <motion.div
        className="relative mt-4 flex-1 rounded-2xl rounded-tl-sm bg-[#E7F7EF] px-4 py-3 text-[15px] leading-relaxed text-[#1A3D32] ring-1 ring-[#0D7C66]/15"
        layout
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 28 }}
      >
        <p>{preview}</p>
        <span className="mt-2 block text-right text-xs text-[#5C7A6E]">{pick("Sahara", "सहारा")}</span>
      </motion.div>

      <Link
        href="/family/whatsapp"
        className="mt-4 text-sm font-medium text-[#0D7C66] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D7C66]"
      >
        {pick("Open WhatsApp log", "WhatsApp लॉग खोलें")}
      </Link>
    </motion.article>
  );
}