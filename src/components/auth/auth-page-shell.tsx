"use client";

import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Phone, Shield } from "lucide-react";
import { MotionConfig, motion } from "motion/react";
import { PhoneAuthForm } from "@/components/auth/phone-auth-form";
import { Wordmark } from "@/components/brand/wordmark";
import { useI18n } from "@/components/i18n-provider";
import { isLatinMarketingUi } from "@/lib/i18n";

type Mode = "login" | "signup";

const REASSURANCE = [
  {
    Icon: MessageCircle,
    en: "Sign in with a one-time code on WhatsApp",
    hi: "WhatsApp पर एक बार का कोड — साइन इन हो जाएगा",
  },
  {
    Icon: Phone,
    en: "Morning calls in 14 Indian languages",
    hi: "14 भारतीय भाषाओं में सुबह की कॉल",
  },
  {
    Icon: Shield,
    en: "Key 9 stops the call instantly — always",
    hi: "Key 9 से कॉल तुरंत रुके — हमेशा",
  },
] as const;

function AuthVisualPanel({ compact }: { compact?: boolean }) {
  const { locale, pick } = useI18n();
  const en = isLatinMarketingUi(locale);

  return (
    <div
      className={
        compact
          ? "relative overflow-hidden rounded-2xl border border-[#2A2118]/10 bg-[#EDE4D6] p-4"
          : "relative flex h-full flex-col justify-between overflow-hidden rounded-none bg-[#EDE4D6] p-8 lg:rounded-l-3xl lg:p-10"
      }
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: "url(/kit/grain.png)",
          backgroundSize: "180px",
        }}
        aria-hidden
      />
      <div className="relative">
        {!compact && (
          <p className="font-[family-name:var(--font-display)] text-sm font-semibold uppercase tracking-[0.18em] text-[#8B5E3C]">
            {pick("Home recovery", "घर पर रिकवरी")}
          </p>
        )}
        <h2
          className={
            en
              ? "mt-2 max-w-md font-[family-name:var(--font-display)] text-2xl font-semibold leading-snug text-[#1F1812] lg:text-[1.75rem]"
              : "mt-2 max-w-md font-[family-name:var(--font-mukta)] text-2xl font-semibold leading-snug text-[#1F1812] lg:text-[1.75rem]"
          }
        >
          {pick(
            "Gentle physiotherapy check-ins — family kept in the loop from Bengaluru to Ludhiana.",
            "हल्की फिज़ियोथेरेपी चेक-इन — परिवार हर अपडेट के साथ जुड़ा रहे।",
          )}
        </h2>
      </div>
      <div className={`relative ${compact ? "mt-4 flex gap-4" : "mt-8 space-y-6"}`}>
        <motion.div
          className={
            compact
              ? "relative h-24 w-24 shrink-0 overflow-hidden rounded-xl ring-2 ring-white/80"
              : "relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-2xl ring-4 ring-white/70 shadow-lg shadow-[#2A2118]/10"
          }
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <Image
            src={compact ? "/app/img/papaji-avatar.webp" : "/v4-media/hero-papaji-veranda.png"}
            alt={pick("Papa ji on the veranda at home", "घर की बरामदे में पापा जी")}
            fill
            className="object-cover"
            sizes={compact ? "96px" : "(min-width: 1024px) 400px, 100vw"}
            priority={!compact}
          />
        </motion.div>
        <ul className={compact ? "min-w-0 flex-1 space-y-2" : "space-y-4"}>
          {REASSURANCE.map(({ Icon, en: lineEn, hi: lineHi }, i) => (
            <motion.li
              key={lineEn}
              className="flex gap-3 text-sm leading-snug text-[#3D3228] lg:text-base"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.08 * i, duration: 0.4 }}
            >
              <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-[#F6F0E6] text-[#0D7C66] ring-1 ring-[#2A2118]/8">
                <Icon className="size-4" aria-hidden />
              </span>
              <span>{pick(lineEn, lineHi)}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function AuthPageShell({ mode }: { mode: Mode }) {
  const { t, locale } = useI18n();
  const en = isLatinMarketingUi(locale);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F6F0E6] text-[#1F1812]">
        <header className="border-b border-[#2A2118]/8 bg-[#F6F0E6]/90 px-4 py-3 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
            <Wordmark href="/" variant="inline" size={28} latin={en ? "Sahara" : ""} />
            <Link
              href={mode === "login" ? "/signup" : "/login"}
              className="text-sm font-medium text-[#0D7C66] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D7C66]"
            >
              {mode === "login" ? t("nav.signup") : t("nav.login")}
            </Link>
          </div>
        </header>

        <main className="mx-auto grid max-w-6xl lg:min-h-[calc(100vh-4rem)] lg:grid-cols-2 lg:gap-0">
          <div className="hidden lg:block">
            <AuthVisualPanel />
          </div>

          <div className="flex flex-col justify-center px-4 py-8 lg:px-10 lg:py-12">
            <div className="lg:hidden">
              <AuthVisualPanel compact />
            </div>

            <div className="mx-auto w-full max-w-md lg:mt-0 lg:pt-0">
              <div className="mt-6 lg:mt-0">
                <h1
                  className={
                    en
                      ? "font-[family-name:var(--font-display)] text-3xl font-semibold tracking-tight text-[#1F1812]"
                      : "font-[family-name:var(--font-mukta)] text-3xl font-semibold tracking-tight text-[#1F1812]"
                  }
                >
                  {mode === "login" ? t("auth.loginTitle") : t("auth.signupTitle")}
                </h1>
                <p className="mt-2 text-[#6B5C4E]">
                  {mode === "login" ? t("auth.loginSub") : t("auth.signupSub")}
                </p>
              </div>
              <div className="mt-8">
                <PhoneAuthForm mode={mode} />
              </div>
            </div>
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}