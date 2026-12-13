"use client";

import Link from "next/link";
import { Wordmark } from "@/components/brand/wordmark";
import { useI18n } from "@/components/i18n-provider";

export function LandingFooter() {
  const { t } = useI18n();
  return (
    <footer className="border-t-2 border-ink bg-paper-2 px-5 py-10 md:px-8 md:py-14">
      <div className="mx-auto max-w-[1240px] md:grid md:grid-cols-12 md:gap-10">
        <div className="md:col-span-5">
          <Wordmark size={40} href="/" />
          <p className="mt-4 max-w-sm text-small leading-relaxed text-ink-2">{t("landing.disclaimer")}</p>
        </div>
        <nav
          className="mt-8 flex flex-col gap-3 text-small font-semibold md:col-span-4 md:mt-0"
          aria-label="Footer"
        >
          <Link className="hover:text-neem-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" href="/signup">
            {t("nav.getStarted")}
          </Link>
          <Link className="hover:text-neem-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" href="/login">
            {t("nav.login")}
          </Link>
          <Link className="hover:text-neem-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" href="/safety">
            {t("landing.navSafety")}
          </Link>
          <Link className="hover:text-neem-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2" href="/app/video-call">
            Video companion
          </Link>
        </nav>
        <div className="mt-8 text-small text-ink-2 md:col-span-3 md:mt-0">
          <p>{t("landing.footerBuilt")}</p>
          <p className="mt-3 font-semibold text-laal-600">{t("landing.footerEmergency")}</p>
        </div>
      </div>
    </footer>
  );
}