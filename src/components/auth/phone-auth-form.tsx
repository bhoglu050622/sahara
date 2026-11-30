"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { DEMO_ELDER, DEMO_FAMILY, DEMO_OTP } from "@/lib/auth/constants";
import { DemoEntryButtons } from "@/components/demo-entry-buttons";

type Mode = "login" | "signup";

export function PhoneAuthForm({ mode }: { mode: Mode }) {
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
      if (!res.ok) throw new Error(data.error ?? "Could not send OTP");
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
          ? { phone: p, otp: o, demo: !!useDemoPhone }
          : { name, phone: p, otp: o, role };
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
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
          <p className="text-center text-sm text-[#6B5C4E]">or sign in with your phone</p>
        </>
      )}

      {step === "phone" && (
        <div className="space-y-4 rounded-2xl border border-[#E8D8C4] bg-white p-6 shadow-sm">
          {mode === "signup" && (
            <label className="block">
              <span className="text-sm font-medium text-[#5C4A3A]">Your name</span>
              <input
                className="mt-1 w-full rounded-xl border border-[#E8D8C4] px-4 py-3 text-lg"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ramesh Sharma"
              />
            </label>
          )}
          <label className="block">
            <span className="text-sm font-medium text-[#5C4A3A]">Mobile (+91)</span>
            <input
              className="mt-1 w-full rounded-xl border border-[#E8D8C4] px-4 py-3 text-lg tracking-wide"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="98XXX XXXXX"
              inputMode="tel"
            />
          </label>
          {error && <p className="text-sm text-[#B42318]">{error}</p>}
          <button
            type="button"
            disabled={busy || (mode === "signup" && name.length < 2) || phone.length < 8}
            onClick={() => void sendOtp()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D7C66] py-3.5 text-base font-semibold text-white hover:bg-[#0a6b58] disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-5 animate-spin" /> : null}
            Continue · आगे बढ़ें
          </button>
        </div>
      )}

      {step === "role" && mode === "signup" && (
        <div className="space-y-3 rounded-2xl border border-[#E8D8C4] bg-white p-6">
          <p className="font-[family-name:var(--font-mukta)] text-lg font-semibold">आप कौन हैं?</p>
          <button
            type="button"
            onClick={() => setRole("elder")}
            className={`w-full rounded-xl border-2 px-4 py-4 text-left ${role === "elder" ? "border-[#0D7C66] bg-[#F0FAF7]" : "border-[#E8D8C4]"}`}
          >
            <span className="font-semibold">मैं व्यायाम करने वाले/बुज़ुर्ग हूँ</span>
            <span className="mt-1 block text-sm text-[#6B5C4E]">I am the elder doing exercises at home</span>
          </button>
          <button
            type="button"
            onClick={() => setRole("family")}
            className={`w-full rounded-xl border-2 px-4 py-4 text-left ${role === "family" ? "border-[#0D7C66] bg-[#F0FAF7]" : "border-[#E8D8C4]"}`}
          >
            <span className="font-semibold">मैं परिवार/देखभाल करने वाला हूँ</span>
            <span className="mt-1 block text-sm text-[#6B5C4E]">I monitor my parent from another city</span>
          </button>
          <button
            type="button"
            onClick={() => setStep("otp")}
            className="w-full rounded-xl bg-[#0D7C66] py-3 font-semibold text-white"
          >
            Next · अगला
          </button>
        </div>
      )}

      {step === "otp" && (
        <div className="space-y-4 rounded-2xl border border-[#E8D8C4] bg-white p-6">
          <p className="rounded-lg bg-[#FFF8F0] px-3 py-2 text-sm text-[#5C4A3A]">
            Demo OTP on screen: <strong className="text-lg tracking-widest">{demoCode}</strong>
            <span className="mt-1 block text-xs">Any 6 digits also work in sandbox.</span>
          </p>
          <input
            className="w-full rounded-xl border border-[#E8D8C4] px-4 py-3 text-center text-2xl tracking-[0.35em]"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="······"
            inputMode="numeric"
          />
          {error && <p className="text-sm text-[#B42318]">{error}</p>}
          <button
            type="button"
            disabled={busy}
            onClick={() => void submit()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D7C66] py-3.5 font-semibold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 className="size-5 animate-spin" /> : null}
            {mode === "login" ? "Log in" : "Create account"}
          </button>
          {mode === "login" && (
            <div className="flex gap-2">
              <button type="button" className="flex-1 rounded-lg border border-[#E8D8C4] py-2 text-sm" onClick={() => void submit("elder")}>
                Demo elder
              </button>
              <button type="button" className="flex-1 rounded-lg border border-[#E8D8C4] py-2 text-sm" onClick={() => void submit("family")}>
                Demo family
              </button>
            </div>
          )}
        </div>
      )}

      <p className="text-center text-sm text-[#6B5C4E]">
        {mode === "login" ? (
          <>
            New here? <Link href="/signup" className="font-medium text-[#0D7C66] underline-offset-2 hover:underline">Sign up</Link>
          </>
        ) : (
          <>
            Already registered? <Link href="/login" className="font-medium text-[#0D7C66] underline-offset-2 hover:underline">Log in</Link>
          </>
        )}
      </p>
    </div>
  );
}