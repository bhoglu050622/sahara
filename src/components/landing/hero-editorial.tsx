"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { useI18n } from "@/components/i18n-provider";
import { InViewSection } from "@/components/landing/in-view-section";
import { TrustBar } from "@/components/landing/trust-bar";
import { VoiceWaveform } from "@/components/landing/voice-waveform";
import { V4_MEDIA, CAST } from "@/v4/contracts";
import { uiScriptFamily } from "@/lib/i18n";
import { displaySalutation } from "@/lib/i18n/persona-display";
import { cn } from "@/lib/utils";

const { heroMotion } = V4_MEDIA;

export function HeroEditorial() {
  const { t, locale } = useI18n();
  const script = uiScriptFamily(locale);
  const elderLabel = displaySalutation(locale, CAST.elder.salutation.en);

  return (
    <InViewSection className="relative overflow-hidden px-5 pb-14 pt-6 md:px-8 md:pb-20 md:pt-12">
      <div className="mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <motion.div
          className="lg:col-span-5 xl:col-span-5"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-small font-medium tracking-wide text-neem-800">{t("landing.overline")}</p>
          <h1 className="mt-3 font-display text-display font-semibold leading-[1.12] text-ink text-balance">
            {t("landing.headline")}
          </h1>
          <p
            className={cn(
              "mt-5 max-w-[36rem] text-lead leading-relaxed text-ink-2",
              script === "devanagari" && "font-deva",
            )}
          >
            {t("landing.heroLead")}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/signup"
              className="inline-flex min-h-14 items-center justify-center rounded-md bg-neem-700 px-8 text-center text-lg font-semibold text-sheet transition-colors hover:bg-neem-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neem-700"
            >
              {t("nav.getStarted")}
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-14 items-center justify-center rounded-md border border-ink/15 bg-sheet px-8 text-center text-lg font-semibold text-ink transition-colors hover:border-neem-700/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {t("nav.login")}
            </Link>
          </div>
          <TrustBar />
          <p className="mt-4 text-caption text-ink-3">{t("landing.disclaimer")}</p>
        </motion.div>

        <motion.div
          className="lg:col-span-7 xl:col-span-7"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
        >
          <figure className="relative mx-auto w-full max-w-[580px]">
            <div className="overflow-hidden rounded-2xl border border-ink/10 bg-paper-2 shadow-[0_24px_60px_-20px_rgba(28,25,23,0.22)]">
              <div className="relative aspect-[4/5] w-full sm:aspect-video">
                <video
                  className="absolute inset-0 h-full w-full object-cover"
                  src={heroMotion.src}
                  poster={heroMotion.poster}
                  muted
                  playsInline
                  loop
                  autoPlay
                  preload="metadata"
                  aria-label={heroMotion.alt}
                />
                <motion.div
                  className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-xl border border-white/40 bg-sheet/75 px-4 py-3 shadow-lg backdrop-blur-md sm:bottom-5 sm:left-5 sm:right-auto sm:min-w-[17rem]"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35, duration: 0.4 }}
                >
                  <Image
                    src="/app/img/papaji-avatar.webp"
                    alt=""
                    width={44}
                    height={44}
                    className="size-11 shrink-0 rounded-full border border-ink/10 object-cover"
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-small font-semibold text-ink">
                      {elderLabel}
                      <span className="font-normal text-ink-3"> · 7:15 AM</span>
                    </p>
                    <p className="text-caption text-neem-800">12 mins complete</p>
                  </div>
                  <VoiceWaveform barCount={6} className="hidden shrink-0 sm:flex" />
                </motion.div>
              </div>
            </div>
          </figure>
        </motion.div>
      </div>
    </InViewSection>
  );
}