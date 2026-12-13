"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Loader2, MessageCircle } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { GoogleSignInButton } from "@/components/hydrogen/google-sign-in";
import { PaperGrain } from "@/components/hydrogen/paper-grain";
import { PageTransition, PressSpring } from "@/components/ui/motion-primitives";
import { SignupHeroPanel } from "@/components/pages/signup/signup-hero-panel";
import { SignupOtpBoxes } from "@/components/pages/signup/signup-otp-boxes";
import { SignupSummaryCards } from "@/components/pages/signup/signup-summary-cards";
import {
  clearDraftStorage,
  parseDraft,
  postJson,
  readDraftRaw,
  subscribeDraft,
  writeDraft,
  type SignupDraft,
} from "@/components/pages/signup/signup-draft";

const FIELD =
  "mt-1.5 block w-full min-h-14 min-w-0 rounded-btn border border-rule bg-sheet px-4 text-body text-ink placeholder:text-ink-3/50 focus-visible:outline-none focus-visible:shadow-focus";
const ease = [0.22, 1, 0.36, 1] as const;

export function CreateAccount() {
  const rawDraft = useSyncExternalStore(subscribeDraft, readDraftRaw, () => "");
  const draft = useMemo(() => parseDraft(rawDraft), [rawDraft]);
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const reduced = useReducedMotion();

  const patch = (next: Partial<SignupDraft>) => writeDraft({ ...draft, ...next });

  const digits = draft.rohitPhone.replace(/\D/g, "").slice(-10);
  const verified = otp.replace(/\D/g, "").length === 6;
  const stepTyped = step as 1 | 2 | 3;

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = window.setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendIn]);

  const sendOtp = async () => {
    setError(null);
    if (digits.length !== 10) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    setBusy(true);
    try {
      const { res, data } = await postJson("/api/auth/otp/send", { phone: digits });
      if (!res.ok) throw new Error(data.error || "Could not send the WhatsApp code.");
      setResendIn(30);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const activate = async () => {
    setError(null);
    const code = otp.replace(/\D/g, "");
    if (code.length !== 6) {
      setError("Enter the 6-digit WhatsApp code from step 1.");
      setStep(1);
      return;
    }
    if (!draft.consent) {
      setError("Please confirm the safety notice before activating.");
      setStep(3);
      return;
    }
    setBusy(true);
    try {
      const { res, data } = await postJson("/api/auth/signup", {
        name: draft.rohitName.trim() || "Rohit Prasad",
        phone: digits,
        otp: code,
        role: "family",
        uiLocale: "en-IN",
      });
      if (!res.ok) {
        if (res.status === 409) {
          const login = await postJson("/api/auth/login", { phone: digits, otp: code, uiLocale: "en-IN" });
          if (login.res.ok) {
            window.location.href = login.data.redirect || "/family";
            return;
          }
        }
        throw new Error(data.error || "Could not activate morning calls. Try the code again.");
      }
      clearDraftStorage();
      window.location.href = data.redirect || "/family";
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <motion.div className="relative min-h-screen w-full min-w-0 bg-paper text-ink antialiased">
      <PaperGrain />
      <div className="relative z-10 mx-auto flex min-h-screen w-full min-w-0 max-w-[1440px] flex-col px-3 pt-4 pb-6 sm:px-6 sm:pt-5 lg:px-8">
        <header className="mb-2 flex min-w-0 items-center justify-between gap-2">
          <Link
            href="/"
            className="sahara-btn inline-flex min-h-11 min-w-11 shrink-0 items-center gap-2 rounded-pill text-ink-2 transition-colors hover:text-ink focus-visible:outline-none focus-visible:shadow-focus"
          >
            <span className="flex size-10 items-center justify-center rounded-full border border-rule bg-sheet">
              <ArrowLeft className="size-5" aria-hidden />
            </span>
            <span className="hidden text-[15px] font-medium sm:inline">Back to home</span>
          </Link>
          <SaharaBrandMark href="/" tone="light" />
          <div className="hidden w-10 shrink-0 sm:block sm:w-[7.5rem]" aria-hidden />
        </header>

        <main className="grid min-h-0 min-w-0 flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-12 lg:gap-8">
          <div className="order-1 flex min-h-0 min-w-0 lg:order-2 lg:col-span-5">
            <PageTransition className="flex min-h-0 min-w-0 flex-1">
              <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-card border border-rule/50 bg-sheet p-4 shadow-warm sm:p-6 lg:p-8">
                <motion.div
                  className="pointer-events-none absolute top-0 right-0 size-48 rounded-full bg-terracotta-50/40 blur-3xl motion-reduce:blur-none"
                  aria-hidden
                />
                <AuthModeTabs />
                <div className="relative mt-5 min-w-0 flex-1">
                  <div className="mb-4 min-w-0">
                    <h1 className="font-display text-[1.75rem] font-semibold leading-[1.05] tracking-tight text-ink sm:text-[2.25rem]">
                      Start caring.
                    </h1>
                    <p className="mt-2 text-body text-ink-2">Three quiet steps. Papa ji keeps his own phone.</p>
                  </div>

                  <div className="mb-5 flex min-w-0 items-center gap-2" aria-label="Onboarding progress">
                    {[1, 2, 3].map((n) => (
                      <StepDot key={n} active={step === n} done={step > n} />
                    ))}
                    <div className="flex min-w-0 flex-1 gap-2">
                      <ProgressSegment filled={step > 1 || (step === 1 && verified)} pct={step > 1 ? 100 : verified ? 60 : 0} />
                      <ProgressSegment filled={step > 2} pct={step > 2 ? 100 : step === 2 ? 60 : 0} />
                    </div>
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={step}
                      initial={reduced ? false : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: 0.36, ease }}
                      className="min-w-0 space-y-4"
                    >
                      {step === 1 ? (
                        <div className="min-w-0 space-y-4">
                          <p className="text-[12px] font-bold uppercase tracking-wide text-terracotta">Verified family account</p>
                          <label className="block min-w-0 text-caption font-bold text-ink-2" htmlFor="signup-name">
                            Full name
                            <input
                              id="signup-name"
                              className={FIELD}
                              value={draft.rohitName}
                              onChange={(e) => patch({ rohitName: e.target.value })}
                              autoComplete="name"
                            />
                          </label>
                          <label className="block min-w-0 text-caption font-bold text-ink-2" htmlFor="signup-city">
                            City
                            <input
                              id="signup-city"
                              className={FIELD}
                              value={draft.rohitCity}
                              onChange={(e) => patch({ rohitCity: e.target.value })}
                              autoComplete="address-level2"
                            />
                          </label>
                          <label className="block min-w-0 text-caption font-bold text-ink-2" htmlFor="signup-phone">
                            WhatsApp number
                            <span className="mt-1.5 flex min-h-14 min-w-0 overflow-hidden rounded-btn border border-rule">
                              <span className="flex shrink-0 items-center gap-1 bg-paper-2 px-3 text-body font-medium">
                                <span aria-hidden>🇮🇳</span>
                                <span className="font-mono tabular-nums">+91</span>
                              </span>
                              <input
                                id="signup-phone"
                                inputMode="numeric"
                                autoComplete="tel-national"
                                placeholder="98765 43210"
                                value={draft.rohitPhone}
                                onChange={(e) => patch({ rohitPhone: e.target.value })}
                                className="min-h-14 min-w-0 flex-1 bg-sheet px-3 font-mono text-body tabular-nums focus-visible:outline-none"
                              />
                            </span>
                          </label>
                          <PressSpring
                            type="button"
                            disabled={busy || digits.length !== 10}
                            onClick={() => void sendOtp()}
                            className="flex min-h-14 w-full min-w-0 items-center justify-center gap-2 rounded-btn bg-terracotta text-body font-bold text-sheet shadow-warm-sm disabled:opacity-50"
                          >
                            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <MessageCircle className="size-5" aria-hidden />}
                            {busy ? "Sending code…" : "Send code on WhatsApp"}
                          </PressSpring>
                          <SignupOtpBoxes
                            value={otp}
                            onChange={setOtp}
                            label="Enter 6-digit code"
                            disabled={busy}
                          />
                          <p className="text-caption text-ink-3">
                            {resendIn > 0 ? (
                              <>
                                Resend in{" "}
                                <span className="font-mono tabular-nums text-terracotta">
                                  0:{String(resendIn).padStart(2, "0")}
                                </span>
                              </>
                            ) : (
                              "Didn't get it? You can resend after the timer."
                            )}
                          </p>
                          {resendIn === 0 ? (
                            <button
                              type="button"
                              onClick={() => void sendOtp()}
                              className="min-h-11 text-body font-bold text-terracotta focus-visible:outline-none focus-visible:shadow-focus"
                            >
                              Resend WhatsApp code
                            </button>
                          ) : null}
                          <GoogleSignInButton onProfile={(name) => patch({ rohitName: name })} />
                        </div>
                      ) : null}

                      {verified ? (
                        <SignupSummaryCards
                          step={step}
                          draft={draft}
                          digits={digits}
                          verified={verified}
                          onPatch={patch}
                        />
                      ) : null}

                      {step > 1 && !verified ? (
                        <p className="text-body text-laal" role="alert">
                          Go back to step 1 to verify your WhatsApp number.
                        </p>
                      ) : null}
                    </motion.div>
                  </AnimatePresence>

                  {error ? (
                    <p className="mt-4 rounded-tile bg-laal-50 px-3 py-2 text-body text-laal" role="alert">
                      {error}
                    </p>
                  ) : null}
                  {busy && step === 3 ? (
                    <p className="mt-3 text-body text-ink-2" aria-live="polite">
                      Scheduling {draft.salutation}&apos;s {draft.callTime} call and saving Dr. Neha Mehta&apos;s routine…
                    </p>
                  ) : null}

                  <div className="mt-6 flex min-w-0 gap-3">
                    {step > 1 ? (
                      <PressSpring
                        type="button"
                        onClick={() => setStep((s) => s - 1)}
                        className="min-h-14 min-w-0 flex-1 rounded-btn border border-rule bg-sheet text-body font-bold text-ink"
                      >
                        Back
                      </PressSpring>
                    ) : null}
                    {step < 3 ? (
                      <PressSpring
                        type="button"
                        disabled={step === 1 && !verified}
                        onClick={() => {
                          if (step === 1 && !verified) return;
                          setStep((s) => s + 1);
                        }}
                        className="flex min-h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-btn bg-terracotta text-body font-bold text-sheet disabled:opacity-50"
                      >
                        Continue
                        <ArrowRight className="size-5" aria-hidden />
                      </PressSpring>
                    ) : (
                      <PressSpring
                        type="button"
                        disabled={busy || !draft.consent}
                        onClick={() => void activate()}
                        className="flex min-h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-btn bg-terracotta text-body font-bold text-sheet disabled:opacity-50"
                      >
                        {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
                        Activate {draft.callTime} calls
                      </PressSpring>
                    )}
                  </div>

                  <p className="mt-5 text-center text-body text-ink-2">
                    Already caring with Sahara?{" "}
                    <Link href="/login" className="font-bold text-terracotta hover:text-terracotta-dark">
                      Sign in
                    </Link>
                  </p>
                  <p className="mt-4 border-t border-rule/40 pt-4 text-center text-caption leading-relaxed text-ink-3">
                    Exercise companion, not a doctor. <span className="font-devanagari">डॉक्टर नहीं</span> · Your data
                    stays private.
                  </p>
                </div>
              </div>
            </PageTransition>
          </div>

          <div className="order-2 min-w-0 lg:order-1 lg:col-span-7">
            <SignupHeroPanel step={stepTyped} />
          </div>
        </main>
      </div>
    </motion.div>
  );
}

function AuthModeTabs() {
  return (
    <div className="relative min-w-0 rounded-pill border border-rule/60 bg-paper-2 p-1.5" role="tablist" aria-label="Auth mode">
      <div className="pointer-events-none absolute top-1.5 bottom-1.5 left-[calc(50%+2px)] w-[calc(50%-6px)] rounded-pill border border-rule/40 bg-sheet shadow-warm-sm motion-safe:transition-transform" />
      <div className="relative grid min-w-0 grid-cols-2 gap-1">
        <Link
          href="/login"
          role="tab"
          aria-selected={false}
          className="sahara-btn relative z-10 min-h-11 rounded-pill py-2.5 text-center text-[15px] font-bold text-ink-3"
        >
          Sign in
        </Link>
        <span role="tab" aria-selected className="relative z-10 min-h-11 py-2.5 text-center text-[15px] font-bold text-ink">
          Create account
        </span>
      </div>
    </div>
  );
}

function StepDot({ active, done }: { active: boolean; done: boolean }) {
  return (
    <span
      className={`size-2.5 shrink-0 rounded-full motion-safe:transition-all ${
        done ? "scale-100 bg-neem" : active ? "scale-110 bg-terracotta" : "bg-rule"
      }`}
      aria-hidden
    />
  );
}

function ProgressSegment({ filled, pct }: { filled: boolean; pct: number }) {
  const reduced = useReducedMotion();
  return (
    <div className="h-0.5 min-w-0 flex-1 overflow-hidden rounded-pill bg-rule">
      <motion.div
        className="h-full bg-terracotta"
        initial={false}
        animate={{ width: reduced ? (filled || pct > 0 ? "100%" : "0%") : `${pct}%` }}
        transition={{ duration: 0.5, ease }}
      />
    </div>
  );
}