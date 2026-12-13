"use client";

import { useCallback, useEffect, useRef, useState, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MessageCircle,
  CheckCheck,
} from "lucide-react";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { GoogleSignInButton } from "@/components/hydrogen/google-sign-in";
import { PaperGrain } from "@/components/hydrogen/paper-grain";
import {
  PageTransition,
  PressSpring,
  Reveal,
  StaggerItem,
  StaggerList,
} from "@/components/ui/motion-primitives";

type AuthError = {
  error?: string;
  code?: string;
  redirect?: string;
  demoCode?: string;
  verificationCode?: string;
  channel?: "whatsapp" | "sms" | "on_screen";
};

const ease = [0.22, 1, 0.36, 1] as const;
const focusRing =
  "focus-visible:outline-none focus-visible:shadow-focus";
const btnBase = `sahara-btn ${focusRing}`;

const DELIVERY_CODES = new Set([
  "whatsapp_send_failed",
  "whatsapp_not_joined",
  "whatsapp_sender_mismatch",
  "whatsapp_not_configured",
  "phone_not_allowlisted",
]);

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as AuthError;
  return { res, data };
}

function formatPhoneDisplay(digits: string) {
  const d = digits.replace(/\D/g, "").slice(-10);
  if (d.length < 10) return `+91 ${d}`;
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}

function isDeliveryFailure(code?: string) {
  return Boolean(code && DELIVERY_CODES.has(code));
}

function safeReturnPath(next: string | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//")) return null;
  return next;
}

export function SignIn() {
  return (
    <Suspense fallback={<SignInFallback />}>
      <SignInInner />
    </Suspense>
  );
}

function SignInFallback() {
  return (
    <div className="relative min-h-screen bg-paper text-ink">
      <PaperGrain />
      <div className="relative z-10 flex min-h-[50vh] items-center justify-center px-5">
        <Loader2 className="size-8 animate-spin text-terracotta" aria-label="Loading sign in" />
      </div>
    </div>
  );
}

function SignInInner() {
  const reduced = useReducedMotion();
  const searchParams = useSearchParams();
  const returnPath = safeReturnPath(searchParams.get("next"));
  const phoneInputRef = useRef<HTMLInputElement>(null);

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deliveryFailed, setDeliveryFailed] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [channel, setChannel] = useState<"whatsapp" | "sms" | "on_screen">("whatsapp");
  const [shownCode, setShownCode] = useState<string | null>(null);

  const digits = phone.replace(/\D/g, "").slice(-10);

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = window.setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendIn]);

  const clearErrors = () => {
    setError(null);
    setDeliveryFailed(false);
  };

  const send = async () => {
    clearErrors();
    if (digits.length !== 10) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      phoneInputRef.current?.focus();
      return;
    }
    setBusy(true);
    try {
      const { res, data } = await postJson("/api/auth/otp/send", { phone: digits });
      if (!res.ok) {
        if (isDeliveryFailure(data.code)) {
          setDeliveryFailed(true);
          setError(null);
          return;
        }
        throw new Error(data.error || "Could not send the code.");
      }
      const screenCode = data.verificationCode || data.demoCode || null;
      setChannel(screenCode ? "on_screen" : data.channel === "sms" ? "sms" : "whatsapp");
      setShownCode(screenCode);
      setStep("otp");
      setOtp("");
      setResendIn(30);
    } catch (err) {
      setError((err as Error).message);
      phoneInputRef.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const verify = async (code: string) => {
    clearErrors();
    setBusy(true);
    try {
      const { res, data } = await postJson("/api/auth/login", {
        phone: digits,
        otp: code,
        uiLocale: "en-IN",
      });
      if (!res.ok) {
        if (data.error === "Invalid OTP") {
          throw new Error("That code didn't match. Please check WhatsApp and try again.");
        }
        if (res.status === 429 || data.error?.includes("Too many")) {
          throw new Error("That code expired or was tried too many times. Send a new code.");
        }
        throw new Error(data.error || "Could not sign in.");
      }
      const dest = data.redirect || returnPath || "/family";
      window.location.href = dest;
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const changeNumber = () => {
    clearErrors();
    setStep("phone");
    setOtp("");
    setResendIn(0);
    queueMicrotask(() => phoneInputRef.current?.focus());
  };

  const resendTimer = `${Math.floor(resendIn / 60)}:${String(resendIn % 60).padStart(2, "0")}`;

  return (
    <motion.div
      className="relative min-h-screen overflow-x-hidden bg-paper text-ink antialiased"
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.28, ease }}
    >
      <PaperGrain />
      <PageTransition className="relative z-10 flex min-h-screen flex-col">
        <header className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-4 pb-2 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-6 lg:px-8">
          <Link
            href="/"
            className={`group inline-flex min-h-11 items-center gap-2 text-ink-2 transition-colors hover:text-ink ${focusRing} rounded-btn`}
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-rule bg-sheet transition-colors group-hover:border-ink/30">
              <ArrowLeft className="size-5" aria-hidden />
            </span>
            <span className="hidden text-[15px] font-medium sm:inline">Back to home</span>
          </Link>
          <SaharaBrandMark href="/" tone="light" />
          <motion.div aria-hidden className="w-10 shrink-0 sm:w-[7.5rem]" />
        </header>

        <main className="mx-auto flex w-full min-w-0 max-w-[1440px] flex-1 items-stretch px-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
          <motion.div
            layout
            className="grid w-full min-w-0 items-stretch gap-6 lg:grid-cols-12 lg:gap-8"
          >
            <Reveal className="order-2 min-w-0 lg:order-1 lg:col-span-7">
              <aside className="relative min-h-[min(420px,55vh)] overflow-hidden rounded-card border border-rule/40 shadow-warm lg:min-h-[760px]">
                <motion.div
                  className="absolute inset-0"
                  initial={reduced ? false : { scale: 1 }}
                  animate={reduced ? undefined : { scale: 1.06 }}
                  transition={{ duration: 18, ease: "easeInOut", repeat: Infinity, repeatType: "reverse" }}
                >
                  <Image
                    src="/v4-media/rohit-bengaluru-whatsapp.png"
                    alt="Rohit in Bengaluru reading a WhatsApp update from Sahara"
                    fill
                    className="object-cover object-center"
                    sizes="(min-width: 1024px) 55vw, 100vw"
                    priority
                  />
                </motion.div>
                <motion.div
                  className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-ink/70 via-ink/15 to-transparent"
                  aria-hidden
                />
                <div className="absolute left-4 top-4 z-20 flex items-center gap-2 rounded-pill border border-rule/50 bg-sheet/95 px-3 py-2 shadow-[var(--shadow-warm)] backdrop-blur-sm sm:left-5 sm:top-5">
                  <Image src="/icon.svg" alt="" width={20} height={20} unoptimized />
                  <span className="text-[13px] font-medium text-ink-2">Rohit · Bengaluru</span>
                </div>

                <StaggerList className="absolute bottom-4 left-4 right-4 z-20 space-y-0 sm:bottom-5 sm:left-6 sm:right-auto sm:max-w-[380px]">
                  <StaggerItem>
                    <div className="overflow-hidden rounded-card border border-rule/50 bg-sheet shadow-warm">
                      <motion.div className="flex items-center gap-3 bg-wa-header px-4 py-2.5">
                        <div className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-white/20">
                          <Image src="/icon.svg" alt="" width={20} height={20} unoptimized />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] font-bold leading-tight text-white">Sahara</p>
                          <p className="text-[11px] leading-tight text-white/75">online</p>
                        </div>
                        <MessageCircle className="size-5 text-white" aria-hidden />
                      </motion.div>
                      <div className="space-y-2.5 bg-wa-chat px-3 py-3">
                        <motion.div
                          className="flex justify-start"
                          initial={reduced ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: reduced ? 0 : 0.15, duration: 0.5, ease }}
                        >
                          <div className="max-w-[92%] rounded-tile rounded-tl-sm border border-black/5 bg-wa-in px-3 py-2 shadow-sm">
                            <p className="text-[14px] leading-snug text-ink">
                              Papa ji finished all 4 movements today 🙏
                            </p>
                            <p className="mt-1 text-[13px] leading-snug text-ink-2">
                              Knee pain: <span className="text-ink-3 line-through">thoda</span> →{" "}
                              <span className="font-bold text-neem-700">kam</span>
                            </p>
                            <p className="mt-1 font-devanagari text-[12px] text-ink-3">
                              पापा जी ने आज सारे 4 व्यायाम पूरे किए
                            </p>
                            <p className="mt-1 text-end font-mono text-[10px] tabular-nums text-ink-3">7:26 AM</p>
                          </div>
                        </motion.div>
                        <motion.div
                          className="flex justify-end"
                          initial={reduced ? false : { opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: reduced ? 0 : 0.45, duration: 0.5, ease }}
                        >
                          <div className="max-w-[88%] rounded-tile rounded-tr-sm border border-black/5 bg-wa-out px-3 py-2 shadow-sm">
                            <p className="text-[14px] leading-snug text-ink">Thank you Sahara ❤️</p>
                            <div className="mt-1 flex items-center justify-end gap-1">
                              <span className="font-mono text-[10px] tabular-nums text-ink-3">7:27 AM</span>
                              <CheckCheck className="size-3.5 text-wa-tick" aria-label="Read" />
                            </div>
                          </div>
                        </motion.div>
                      </div>
                      <motion.div className="flex items-center justify-between gap-2 border-t border-rule/40 bg-sheet px-4 py-2.5">
                        <span className="text-[12px] font-medium text-ink-3">7:26 AM · Indore → Bengaluru</span>
                        <span className="inline-flex items-center gap-1 rounded-pill bg-neem-50 px-2 py-0.5 text-[11px] font-bold text-neem-700">
                          <CheckCircle2 className="size-3.5" aria-hidden />
                          Delivered
                        </span>
                      </motion.div>
                    </div>
                  </StaggerItem>
                </StaggerList>
              </aside>
            </Reveal>

            <section className="order-1 flex min-w-0 lg:order-2 lg:col-span-5">
              <div className="relative flex w-full min-w-0 flex-col overflow-hidden rounded-card border border-rule/50 bg-sheet p-6 shadow-warm sm:p-8 lg:p-9">
                <div
                  className="pointer-events-none absolute right-0 top-0 size-48 -translate-y-1/2 translate-x-1/3 rounded-full bg-terracotta-50/40 blur-3xl"
                  aria-hidden
                />

                <div
                  className="relative mb-7 rounded-pill border border-rule/60 bg-paper-2 p-1.5"
                  role="tablist"
                  aria-label="Auth mode"
                >
                  <div
                    className="absolute bottom-1.5 left-1.5 top-1.5 w-[calc(50%-6px)] rounded-pill border border-rule/40 bg-sheet shadow-[0_1px_0_rgb(28_24_19_/_0.04)]"
                    aria-hidden
                  />
                  <div className="relative grid min-w-0 grid-cols-2 gap-1">
                    <span
                      role="tab"
                      aria-selected={true}
                      className="relative z-10 min-h-11 rounded-pill py-2.5 text-center text-[15px] font-bold text-ink"
                    >
                      Sign in
                    </span>
                    <Link
                      href="/signup"
                      role="tab"
                      aria-selected={false}
                      className={`relative z-10 flex min-h-11 items-center justify-center rounded-pill py-2.5 text-center text-[15px] font-bold text-ink-3 transition-colors hover:text-ink ${focusRing}`}
                    >
                      Create account
                    </Link>
                  </div>
                </div>

                <div className="relative flex min-w-0 flex-1 flex-col">
                  <div className="mb-6 min-w-0">
                    <h1 className="font-display text-[clamp(2rem,5vw,2.5rem)] font-semibold leading-[1.05] tracking-tight text-ink">
                      Welcome back.
                    </h1>
                    <p className="mt-2 text-[17px] leading-relaxed text-ink-2">
                      We&apos;ll send a 6-digit code on WhatsApp.
                    </p>
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    {step === "phone" ? (
                      <motion.div
                        key="phone"
                        className="min-w-0 space-y-5"
                        initial={reduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? undefined : { opacity: 0, y: -8 }}
                        transition={{ duration: 0.28, ease }}
                      >
                        {deliveryFailed ? (
                          <DeliveryFailureBanner
                            phoneLabel={formatPhoneDisplay(digits)}
                            onRetry={() => void send()}
                            onChangeNumber={changeNumber}
                            busy={busy}
                          />
                        ) : null}
                        {!deliveryFailed && error ? (
                          <InlineAlert tone="error" message={error} />
                        ) : null}

                        <motion.div>
                          <label htmlFor="login-phone" className="mb-2 block text-[14px] font-bold text-ink-2">
                            Mobile number
                          </label>
                          <div className="flex min-w-0 gap-2">
                            <motion.div className="flex h-14 shrink-0 items-center gap-1.5 rounded-btn border border-rule bg-paper-2 px-3.5 text-[16px] font-medium text-ink">
                              <span aria-hidden>🇮🇳</span>
                              <span className="font-mono tabular-nums">+91</span>
                            </motion.div>
                            <input
                              ref={phoneInputRef}
                              id="login-phone"
                              type="tel"
                              inputMode="numeric"
                              autoComplete="tel-national"
                              placeholder="98765 43210"
                              maxLength={14}
                              value={phone}
                              onChange={(e) => {
                                setPhone(e.target.value);
                                if (deliveryFailed) setDeliveryFailed(false);
                              }}
                              className={`h-14 min-w-0 flex-1 rounded-btn border border-rule bg-sheet px-4 font-mono text-[18px] text-ink placeholder:text-ink-3/50 ${focusRing}`}
                            />
                          </div>
                          <p className="mt-2 text-[13px] text-ink-3">
                            Use the number linked to WhatsApp for Rohit.
                          </p>
                        </motion.div>

                        <PressSpring
                          type="button"
                          disabled={busy || digits.length !== 10}
                          onClick={() => void send()}
                          className={`${btnBase} flex h-14 min-h-14 w-full items-center justify-center gap-2.5 rounded-btn bg-terracotta text-[17px] font-bold text-sheet shadow-[0_1px_0_rgb(28_24_19_/_0.04)] transition-colors hover:bg-terracotta-dark disabled:pointer-events-none disabled:opacity-50`}
                        >
                          {busy ? (
                            <Loader2 className="size-5 animate-spin" aria-hidden />
                          ) : (
                            <MessageCircle className="size-6" aria-hidden />
                          )}
                          {busy ? "Sending code on WhatsApp…" : "Send code on WhatsApp"}
                        </PressSpring>
                      </motion.div>
                    ) : (
                      <motion.div
                        key="otp"
                        className="min-w-0 space-y-5"
                        initial={reduced ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? undefined : { opacity: 0, y: -8 }}
                        transition={{ duration: 0.28, ease }}
                      >
                        {deliveryFailed ? (
                          <DeliveryFailureBanner
                            phoneLabel={formatPhoneDisplay(digits)}
                            onRetry={() => void send()}
                            onChangeNumber={changeNumber}
                            busy={busy}
                          />
                        ) : null}
                        <div className="min-w-0">
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[14px] font-bold text-ink-2">Enter 6-digit code</span>
                            <button
                              type="button"
                              onClick={changeNumber}
                              className={`min-h-11 px-2 text-[13px] font-medium text-terracotta transition-colors hover:text-terracotta-dark ${focusRing} rounded-btn`}
                            >
                              Change number
                            </button>
                          </div>
                          {channel === "on_screen" && shownCode ? (
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-btn border border-terracotta/30 bg-terracotta/5 px-4 py-3">
                              <p className="text-[14px] text-ink-2">
                                Your 6-digit verification code:{" "}
                                <span className="font-mono text-[18px] font-bold tracking-[0.2em] text-ink tabular-nums">
                                  {shownCode}
                                </span>
                              </p>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => {
                                  setOtp(shownCode);
                                  void verify(shownCode);
                                }}
                                className={`min-h-11 rounded-btn bg-terracotta px-4 text-[14px] font-bold text-sheet transition-colors hover:bg-terracotta-dark disabled:opacity-50 ${focusRing}`}
                              >
                                Use this code
                              </button>
                            </div>
                          ) : (
                            <p className="mb-4 text-[14px] text-ink-3">
                              {channel === "sms" ? "We sent a 6-digit code by SMS to " : "We sent a 6-digit code on WhatsApp to "}
                              <span className="font-mono text-ink tabular-nums">{formatPhoneDisplay(digits)}</span>
                            </p>
                          )}
                          <OtpBoxes
                            value={otp}
                            onChange={setOtp}
                            onComplete={(code) => void verify(code)}
                            disabled={busy}
                          />
                          {error ? <InlineAlert tone="error" message={error} className="mt-4" /> : null}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[13px] text-ink-3">Didn&apos;t get it?</span>
                            {resendIn > 0 ? (
                              <span className="font-mono text-[13px] tabular-nums text-ink-2">
                                Resend in{" "}
                                <span className="font-medium text-terracotta">{resendTimer}</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void send()}
                                className={`min-h-11 px-2 text-[13px] font-bold text-terracotta transition-colors hover:text-terracotta-dark disabled:opacity-50 ${focusRing} rounded-btn`}
                              >
                                {channel === "whatsapp" ? "Resend code on WhatsApp" : "Get a new code"}
                              </button>
                            )}
                          </div>
                        </div>

                        <PressSpring
                          type="button"
                          disabled={busy || otp.replace(/\D/g, "").length !== 6}
                          onClick={() => void verify(otp.replace(/\D/g, ""))}
                          className={`${btnBase} flex h-14 w-full items-center justify-center gap-2 rounded-btn bg-terracotta text-[17px] font-bold text-sheet hover:bg-terracotta-dark disabled:opacity-50`}
                        >
                          {busy ? (
                            <>
                              <Loader2 className="size-5 animate-spin" aria-hidden />
                              Checking code…
                            </>
                          ) : (
                            <>
                              Verify &amp; continue
                              <ArrowRight className="size-5" aria-hidden />
                            </>
                          )}
                        </PressSpring>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="my-6 flex items-center gap-3">
                    <div className="h-px flex-1 bg-rule" aria-hidden />
                    <span className="text-[12px] font-medium uppercase tracking-wider text-ink-3">or</span>
                    <div className="h-px flex-1 bg-rule" aria-hidden />
                  </div>

                  <GoogleSignInButton onProfile={() => undefined} />

                  <div className="mt-7 border-t border-rule/50 pt-6">
                    <motion.div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13px] font-bold uppercase tracking-wide text-ink-2">
                        New here? Create account covers
                      </p>
                      <Link
                        href="/signup"
                        className={`min-h-11 text-[13px] font-bold text-terracotta hover:text-terracotta-dark ${focusRing} inline-flex items-center rounded-btn px-1`}
                      >
                        See steps →
                      </Link>
                    </motion.div>
                    <div className="space-y-2.5 rounded-tile border border-rule/50 bg-paper p-3.5">
                      <p className="flex items-center gap-3 text-[14px] text-ink">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-neem font-mono text-[11px] font-bold text-white">
                          1
                        </span>
                        Who we care for · Papa ji, 72, Indore
                      </p>
                      <p className="flex items-center gap-3 text-[14px] text-ink-2">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-rule bg-paper-2 font-mono text-[11px] font-bold text-ink-2">
                          2
                        </span>
                        Morning call · 7:15 AM · keypad OK
                      </p>
                      <p className="flex items-center gap-3 text-[14px] text-ink-2">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-rule bg-paper-2 font-mono text-[11px] font-bold text-ink-2">
                          3
                        </span>
                        Care program · Dr. Neha&apos;s Week-3 Knee
                      </p>
                    </div>
                  </div>

                  <p className="mt-6 text-center text-[14px] text-ink-2">
                    New to Sahara?{" "}
                    <Link
                      href="/signup"
                      className={`font-bold text-terracotta underline-offset-4 hover:underline ${focusRing} rounded-sm`}
                    >
                      Set up 7:15 AM calls
                    </Link>
                  </p>

                  <p className="mt-3 text-center text-[14px] text-ink-2">
                    Just want to see it?{" "}
                    <Link
                      href="/app/video-call"
                      className={`font-bold text-terracotta underline-offset-4 hover:underline ${focusRing} rounded-sm`}
                    >
                      Start Papa ji&apos;s session →
                    </Link>
                  </p>

                  <p className="mt-4 text-center font-devanagari text-caption text-ink-3" lang="hi">
                    Exercise companion, not a doctor · डॉक्टर नहीं
                  </p>
                </div>
              </div>
            </section>
          </motion.div>
        </main>
      </PageTransition>
    </motion.div>
  );
}

function DeliveryFailureBanner({
  phoneLabel,
  onRetry,
  onChangeNumber,
  busy,
}: {
  phoneLabel: string;
  onRetry: () => void;
  onChangeNumber: () => void;
  busy: boolean;
}) {
  return (
    <div
      role="alert"
      className="rounded-tile border border-dhoop/40 bg-dhoop-100/80 p-4 text-ink-2"
    >
      <p className="text-[15px] font-bold leading-snug text-ink">
        WhatsApp couldn&apos;t deliver the code
      </p>
      <p className="mt-1.5 text-[14px] leading-relaxed">
        We couldn&apos;t reach WhatsApp on{" "}
        <span className="font-mono font-medium text-ink tabular-nums">{phoneLabel}</span>. Check the
        number is on WhatsApp, then try again.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <PressSpring
          type="button"
          disabled={busy}
          onClick={onRetry}
          className={`${btnBase} min-h-11 flex-1 rounded-btn border border-dhoop/50 bg-sheet px-4 text-[14px] font-bold text-ink hover:bg-paper disabled:opacity-50 sm:flex-none`}
        >
          {busy ? "Trying again…" : "Try WhatsApp again"}
        </PressSpring>
        <button
          type="button"
          onClick={onChangeNumber}
          className={`${btnBase} min-h-11 flex-1 rounded-btn border border-rule bg-sheet/80 px-4 text-[14px] font-bold text-terracotta sm:flex-none`}
        >
          Change number
        </button>
      </div>
      <p className="mt-3 text-[12px] leading-relaxed text-ink-3">
        Still stuck? Ask Rohit&apos;s family helper to call.
      </p>
    </div>
  );
}

function InlineAlert({ tone, message, className = "" }: { tone: "error"; message: string; className?: string }) {
  return (
    <p
      role="alert"
      className={`rounded-tile px-3 py-2.5 text-[15px] leading-snug ${
        tone === "error" ? "bg-laal-50 text-laal" : ""
      } ${className}`}
    >
      {message}
    </p>
  );
}

function OtpBoxes({
  value,
  onChange,
  onComplete,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
  onInvalid?: () => void;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const clean = value.replace(/\D/g, "").slice(0, 6);
  const chars = Array.from({ length: 6 }, (_, i) => clean[i] ?? "");
  const focusIndex = Math.min(clean.length, 5);

  const write = useCallback(
    (next: string) => {
      const digits = next.replace(/\D/g, "").slice(0, 6);
      onChange(digits);
      if (digits.length === 6) onComplete?.(digits);
    },
    [onChange, onComplete],
  );

  useEffect(() => {
    if (disabled) return;
    refs.current[focusIndex]?.focus();
  }, [focusIndex, disabled]);

  return (
    <motion.div
      className="flex min-w-0 justify-between gap-1.5 sm:gap-2.5"
      role="group"
      aria-label="One-time password"
    >
      {chars.map((ch, i) => {
        const filled = Boolean(ch);
        const active = i === clean.length && clean.length < 6;
        return (
          <div
            key={i}
            className={`relative flex h-14 min-w-0 flex-1 items-center justify-center rounded-btn border-2 bg-sheet transition-shadow sm:h-16 ${
              active || filled
                ? "border-terracotta ring-[3px] ring-terracotta-50"
                : "border-rule focus-within:border-terracotta focus-within:shadow-focus"
            }`}
          >
            <input
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={i === 0 ? "one-time-code" : "off"}
              aria-label={`Digit ${i + 1}`}
              disabled={disabled}
              value={ch}
              maxLength={1}
              className="h-full w-full bg-transparent text-center font-mono text-[22px] font-medium tabular-nums text-ink outline-none sm:text-[24px]"
              onPaste={(e) => {
                e.preventDefault();
                write(e.clipboardData.getData("text"));
              }}
              onChange={(e) => {
                const digit = e.target.value.replace(/\D/g, "").slice(-1);
                const next = `${clean.slice(0, i)}${digit}${clean.slice(i + 1)}`.replace(/\D/g, "").slice(0, 6);
                onChange(next);
                if (digit && i < 5) refs.current[i + 1]?.focus();
                if (next.length === 6) onComplete?.(next);
              }}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && !chars[i] && i > 0) refs.current[i - 1]?.focus();
                if (e.key === "Enter" && clean.length === 6) onComplete?.(clean);
              }}
            />
          </div>
        );
      })}
    </motion.div>
  );
}