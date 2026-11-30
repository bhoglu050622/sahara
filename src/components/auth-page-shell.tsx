"use client";

import { PhoneAuthForm } from "@/components/auth/phone-auth-form";
import { MarketingHeader } from "@/components/marketing-header";
import { useI18n } from "@/components/i18n-provider";

export function AuthPageShell({ mode }: { mode: "login" | "signup" }) {
  const { t, locale } = useI18n();
  return (
    <div className="min-h-screen bg-[#FAF6F1]">
      <MarketingHeader showAuth={mode === "login"} />
      <main className="px-4 py-10">
        <h1
          className={
            locale === "hi"
              ? "text-center font-[family-name:var(--font-mukta)] text-3xl font-semibold"
              : "text-center text-3xl font-semibold"
          }
        >
          {mode === "login" ? t("auth.loginTitle") : t("auth.signupTitle")}
        </h1>
        <p className="mt-2 text-center text-[#6B5C4E]">{mode === "login" ? t("auth.loginSub") : t("auth.signupSub")}</p>
        <div className="mt-8">
          <PhoneAuthForm mode={mode} />
        </div>
      </main>
    </div>
  );
}