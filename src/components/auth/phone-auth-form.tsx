"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { DEMO_ELDER, DEMO_FAMILY, DEMO_OTP } from "@/lib/auth/constants";
import { DemoEntryButtons } from "@/components/demo-entry-buttons";
import { useI18n } from "@/components/i18n-provider";

type Mode = "login" | "signup";

/** Server errors are English; show the Hindi wording for the ones a person can actually hit. */
const ERROR_HI: Record<string, string> = {
  "Invalid OTP": "OTP गलत है। 6 अंक डालिए।",
  "Account not found. Please sign up first.": "यह नंबर रजिस्टर नहीं है। पहले खाता बनाइए।",
  "Phone already registered. Log in instead.": "यह नंबर पहले से रजिस्टर है। लॉग इन कीजिए।",
  "Name, phone, and role required": "नाम, फ़ोन और भूमिका ज़रूरी है।",
  "Enter a valid 10-digit Indian mobile number": "सही 10 अंकों का मोबाइल नंबर डालिए।",
};

export function PhoneAuthForm({ mode }: { mode: Mode }) {
  const { t, locale, pick } = useI18n();
  const localizeError = (msg: string) => (locale === "hi" ? (ERROR_HI[msg] ?? msg) : msg);
  const [step, setStep] = useState<"phone" | "otp" | "role">("phone");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [role, setRole] = useState<"elder" | "family">("elder");
  const [demoCode, setDemoCode] = useState(DEMO_OTP);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendOtp = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/auth/otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? pick("Could not send OTP", "OTP नहीं भेजा जा सका"));
      setDemoCode(data.demoCode ?? DEMO_OTP);
      setStep(mode === "signup" ? "role" : "otp");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async (useDemoPhone?: "elder" | "family") => {
    setError(null);
    setBusy(true);
    const p = useDemoPhone === "elder" ? DEMO_ELDER.phone : useDemoPhone === "family" ? DEMO_FAMILY.phone : phone;
    const o = otp || DEMO_OTP;
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const body =
        mode === "login"
          ? { phone: p, otp: o, demo: !!useDemoPhone, uiLocale: locale }
          : { name, phone: p, otp: o, role, uiLocale: locale };
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? pick("Something went wrong. Try again.", "कुछ गड़बड़ हुई। फिर कोशिश करें।"));
      window.location.href = data.redirect ?? "/";
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      {mode === "login" && (
        <>
          <DemoEntryButtons />
          <p className="text-center text-sm text-[#6B5C4E]">{t("auth.demoOrPhone")}</p>
        </>
      )}

      {step === "phone" && (
        <div className="space-y-4 rounded-2xl border border-[#2A2118]/10 bg-white p-6">
          {mode === "signup" && (
            <label className="block">
              <span className="text-sm font-medium text-[#5C4A3A]">{t("auth.nameLabel")}</span>
              <input
                className="mt-1 w-full rounded-xl border border-[#E8D8C4] px-4 py-3 text-lg"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ramesh Sharma"
              />
            </label>
          )}
          <label className="block">
            <span className="text-sm font-medium text-[#5C4A3A]">{t("auth.phoneLabel")}</span>
            <input
              className="mt-1 w-full rounded-xl border border-[#E8D8C4] px-4 py-3 text-lg tracking-wide"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98XXX XXXXX"
              inputMode="tel"
            />
          </label>
          {error && <p className="text-sm text-[#B42318]">{localizeError(error)}</p>}
          <button
            type="button"
            disabled={busy || (mode === "signup" && name.length < 2) || phone.length < 8}
            onClick={() => void sendOtp()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D7C66] py-3.5 text-base font-medium text-white transition-colors hover:bg-[#0a6b58] disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-5 animate-spin" /> : null}
            {t("auth.continue")}
          </button>
        </div>
      )}

      {step === "role" && mode === "signup" && (
        <div className="space-y-3 rounded-2xl border border-[#2A2118]/10 bg-white p-6">
          <p className="font-[family-name:var(--font-mukta)] text-lg font-semibold">{t("auth.whoTitle")}</p>
          <button
            type="button"
            onClick={() => setRole("elder")}
            className={`w-full rounded-xl border px-4 py-4 text-left transition-colors ${role === "elder" ? "border-[#0D7C66] bg-[#F0FAF7]" : "border-[#2A2118]/12 hover:bg-[#FFFDFA]"}`}
          >
            <span className="font-medium">{t("auth.whoElder")}</span>
          </button>
          <button
            type="button"
            onClick={() => setRole("family")}
            className={`w-full rounded-xl border px-4 py-4 text-left transition-colors ${role === "family" ? "border-[#0D7C66] bg-[#F0FAF7]" : "border-[#2A2118]/12 hover:bg-[#FFFDFA]"}`}
          >
            <span className="font-medium">{t("auth.whoFamily")}</span>
          </button>
          <button
            type="button"
            onClick={() => setStep("otp")}
            className="w-full rounded-xl bg-[#0D7C66] py-3 font-medium text-white transition-colors hover:bg-[#0a6b58]"
          >
            {t("auth.next")}
          </button>
        </div>
      )}

      {step === "otp" && (
        <div className="space-y-4 rounded-2xl border border-[#2A2118]/10 bg-white p-6">
          <p className="rounded-lg bg-[#F3EEE6] px-3 py-2 text-sm text-[#5C4A3A]">
            {t("auth.demoOtpHint")} <strong className="text-lg font-medium tracking-[0.2em] tabular-nums">{demoCode}</strong>
          </p>
          <input
            className="w-full rounded-xl border border-[#E8D8C4] px-4 py-3 text-center text-2xl tracking-[0.35em]"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="······"
            inputMode="numeric"
          />
          {error && <p className="text-sm text-[#B42318]">{localizeError(error)}</p>}
          <button
            type="button"
            disabled={busy}
            onClick={() => void submit()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D7C66] py-3.5 font-medium text-white transition-colors hover:bg-[#0a6b58] disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-5 animate-spin" /> : null}
            {mode === "login" ? t("auth.logIn") : t("auth.createAccount")}
          </button>
          {mode === "login" && (
            <div className="flex gap-2">
              <button type="button" className="flex-1 rounded-lg border border-[#E8D8C4] py-2 text-sm" onClick={() => void submit("elder")}>
                {pick("Demo elder", "डेमो बुज़ुर्ग")}
              </button>
              <button type="button" className="flex-1 rounded-lg border border-[#E8D8C4] py-2 text-sm" onClick={() => void submit("family")}>
                {pick("Demo family", "डेमो परिवार")}
              </button>
            </div>
          )}
        </div>
      )}

      <p className="text-center text-sm text-[#6B5C4E]">
        {mode === "login" ? (
          <>
            {t("auth.newHere")}{" "}
            <Link href="/signup" className="font-medium text-[#0D7C66] underline-offset-2 hover:underline">
              {t("nav.signup")}
            </Link>
          </>
        ) : (
          <>
            {t("auth.alreadyRegistered")}{" "}
            <Link href="/login" className="font-medium text-[#0D7C66] underline-offset-2 hover:underline">
              {t("nav.login")}
            </Link>
          </>
        )}
      </p>
    </div>
  );
}