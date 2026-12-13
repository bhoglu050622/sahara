"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { DEMO_OTP } from "@/lib/auth/constants";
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
      setStep(mode === "signup" ? "role" : "otp");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const body =
        mode === "login"
          ? { phone, otp: otp || DEMO_OTP, demo: false, uiLocale: locale }
          : { name, phone, otp: otp || DEMO_OTP, role, uiLocale: locale };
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
      {step === "phone" && (
        <div className="space-y-4 rounded-2xl border border-[#2A2118]/10 bg-white p-6 shadow-sm shadow-[#2A2118]/5">
          {mode === "signup" && (
            <label className="block">
              <span className="text-sm font-medium text-[#5C4A3A]">{t("auth.nameLabel")}</span>
              <input
                className="mt-1 w-full rounded-xl border border-[#E8D8C4] bg-[#FFFDFA] px-4 py-3 text-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#0D7C66]"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ramesh Sharma"
              />
            </label>
          )}
          <label className="block">
            <span className="text-sm font-medium text-[#5C4A3A]">{t("auth.phoneLabel")}</span>
            <input
              className="mt-1 w-full rounded-xl border border-[#E8D8C4] bg-[#FFFDFA] px-4 py-3 text-lg tracking-wide focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#0D7C66]"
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
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D7C66] py-3.5 text-base font-medium text-white transition-colors hover:bg-[#0a6b58] disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D7C66]"
          >
            {busy ? <Loader2 className="size-5 animate-spin" /> : null}
            {t("auth.continue")}
          </button>
        </div>
      )}

      {step === "role" && mode === "signup" && (
        <div className="space-y-3 rounded-2xl border border-[#2A2118]/10 bg-white p-6 shadow-sm shadow-[#2A2118]/5">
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
        <div className="space-y-4 rounded-2xl border border-[#2A2118]/10 bg-white p-6 shadow-sm shadow-[#2A2118]/5">
          <p className="rounded-lg bg-[#F3EEE6] px-3 py-2 text-sm text-[#5C4A3A]">
            {pick(
              "Enter the 6-digit code we sent on WhatsApp.",
              "WhatsApp पर भेजा 6 अंकों का कोड डालिए।",
            )}
          </p>
          <input
            className="w-full rounded-xl border border-[#E8D8C4] bg-[#FFFDFA] px-4 py-3 text-center text-2xl tracking-[0.35em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#0D7C66]"
            aria-label={pick("One-time password", "एक बार का पासवर्ड")}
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