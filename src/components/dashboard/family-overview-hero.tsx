"use client";

import Image from "next/image";
import Link from "next/link";
import { Video } from "lucide-react";
import { motion } from "motion/react";
import { AnimatedCount } from "@/components/demo/animated-count";
import { buttonVariants } from "@/components/ui/button";
import {
  displayCity,
  displayElderName,
  displaySalutation,
  formatDailyCallTime,
} from "@/lib/i18n/persona-display";
import { CONDITION_LABELS } from "@/lib/conversation/exercises";
import { STATUS_META } from "@/lib/labels";
import { formatWeekMornings } from "@/lib/stats";
import { useI18n } from "@/components/i18n-provider";
import { isLatinMarketingUi } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Elder, SessionRecord } from "@/lib/types";

export function FamilyOverviewHero({
  elder,
  weekDone,
  safeStreak,
  latestSession,
}: {
  elder: Elder;
  weekDone: number;
  safeStreak: number;
  latestSession?: SessionRecord;
}) {
  const { locale, pick } = useI18n();
  const en = isLatinMarketingUi(locale);
  const status = latestSession ? STATUS_META[latestSession.status] : null;
  const weekCaption = formatWeekMornings(weekDone, en);

  return (
    <motion.section
      className="overflow-hidden rounded-3xl border border-[#2A2118]/10 bg-gradient-to-br from-[#FFFDF8] via-[#F6F0E6] to-[#EDE4D6] p-5 shadow-sm shadow-[#2A2118]/5 md:p-7"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 gap-4">
          <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl ring-2 ring-white md:size-24">
            <Image
              src="/app/img/papaji-avatar.webp"
              alt={pick("Papa ji", "पापा जी")}
              fill
              className="object-cover"
              sizes="96px"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#8B5E3C]">
              {pick("Good morning overview", "सुबह का सारांश")}
            </p>
            <h1 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[#1F1812] md:text-3xl">
              {en
                ? `${displaySalutation(locale, elder.salutation)}'s recovery`
                : `${displaySalutation(locale, elder.salutation)} ki pragati`}
            </h1>
            <p className="mt-1 text-sm text-[#5C4A3A] md:text-base">
              {displayElderName(locale, elder.name)} ·{" "}
              {en ? CONDITION_LABELS[elder.condition].en : CONDITION_LABELS[elder.condition].hi} ·{" "}
              {elder.city ? displayCity(locale, elder.city) : "—"} ·{" "}
              {formatDailyCallTime(locale, elder.callTime)}
            </p>
            {status ? (
              <span
                className={cn(
                  "mt-3 inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ring-1",
                  status.chip,
                )}
              >
                {en ? status.en : status.hi}
                {latestSession
                  ? ` · ${pick("latest call", "आखिरी कॉल")}`
                  : null}
              </span>
            ) : (
              <span className="mt-3 inline-flex rounded-full bg-[#E8F5F0] px-3 py-1 text-sm font-medium text-[#0D5C4A] ring-1 ring-[#0D7C66]/25">
                {pick("Waiting for the first morning call", "पहली सुबह की कॉल का इंतज़ार")}
              </span>
            )}
          </div>
        </div>

        <Link
          href="/app/video-call"
          className={cn(
            buttonVariants({ size: "lg" }),
            "h-12 shrink-0 gap-2 bg-[#C45C3E] text-base text-white hover:bg-[#A84D34] focus-visible:ring-[#C45C3E]",
          )}
        >
          <Video className="size-5" aria-hidden />
          {pick("Open Video Companion", "वीडियो कंपेनियन खोलें")}
        </Link>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[#2A2118]/10 pt-6 md:grid-cols-4">
        <div>
          <dt className="text-sm text-[#6B5C4E]">{pick("Full mornings (7 days)", "पूरी सुबह (7 दिन)")}</dt>
          <dd className="mt-1 font-[family-name:var(--font-display)] text-4xl font-bold tabular-nums text-[#17603F]">
            <AnimatedCount value={weekDone} />
          </dd>
          <dd className="mt-1 text-xs text-[#6B5C4E]">{weekCaption}</dd>
        </div>
        <div>
          <dt className="text-sm text-[#6B5C4E]">{pick("Safe streak", "सुरक्षित लगातार")}</dt>
          <dd className="mt-1 font-[family-name:var(--font-display)] text-4xl font-bold tabular-nums text-[#1F1812]">
            <AnimatedCount value={safeStreak} />
          </dd>
          <dd className="mt-1 text-xs text-[#6B5C4E]">
            {pick(safeStreak === 1 ? "safe day" : "safe days", "सुरक्षित दिन")}
          </dd>
        </div>
        <div className="col-span-2 hidden md:block">
          <dt className="text-sm text-[#6B5C4E]">{pick("Today's rhythm", "आज की लय")}</dt>
          <dd className="mt-2 text-sm leading-relaxed text-[#3D3228]">
            {pick(
              "Sahara calls at the time you set, counts every rep, and sends Rohit a WhatsApp summary when exercises finish.",
              "सेट समय पर Sahara कॉल करती है, हर दोहराव गिनती है, और कसरत पूरी होने पर रोहित को WhatsApp सारांश भेजती है।",
            )}
          </dd>
        </div>
      </dl>
    </motion.section>
  );
}