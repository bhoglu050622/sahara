"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { BilingualLine } from "@/components/hydrogen/bilingual";
import { CALL_LANGUAGES } from "@/components/hydrogen/greetings";
import { GoogleSignInButton } from "@/components/hydrogen/google-sign-in";
import { PaperGrain } from "@/components/hydrogen/paper-grain";

const btn = "sahara-btn focus-visible:outline-none focus-visible:shadow-focus";
const field =
  "mt-1 w-full min-h-14 rounded-btn border border-rule bg-sheet px-4 text-elder text-ink focus-visible:outline-none focus-visible:shadow-focus";

type AuthError = { error?: string };

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as AuthError & { redirect?: string };
  return { res, data };
}

export function HydrogenLogin() {
  return (
    <AuthSplit
      image="/media/gemini/rohit-family-connect.jpg"
      imageAlt="Rohit in Bengaluru reading the morning update about Papa ji"
      quote="7:26 AM WhatsApp message arrives before my coffee in Bengaluru — I know Papa ji walked and his knee felt light."
      quoteBy="Rohit"
    >
      <LoginCard />
    </AuthSplit>
  );
}

function LoginCard() {
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const digits = phone.replace(/\D/g, "").slice(-10);

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = window.setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendIn]);

  const send = async () => {
    setError(null);
    if (digits.length !== 10) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    setBusy(true);
    try {
      const { res, data } = await postJson("/api/auth/otp/send", { phone: digits });
      if (!res.ok) throw new Error(data.error || "Could not send the WhatsApp code.");
      setStep("otp");
      setResendIn(30);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async (code: string) => {
    setError(null);
    setBusy(true);
    try {
      const { res, data } = await postJson("/api/auth/login", { phone: digits, otp: code, uiLocale: "en-IN" });
      if (!res.ok) throw new Error(data.error === "Invalid OTP" ? "That code didn't match. Please check WhatsApp and try again." : data.error || "Could not sign in.");
      window.location.href = data.redirect || "/family";
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="rounded-card border border-rule bg-sheet p-6 shadow-warm md:p-8">
      <SaharaBrandMark />
      <h1 className="mt-6 font-display text-h2 font-bold tracking-[-0.015em]">Family Sign In</h1>
      <p className="mt-2 text-lead text-ink-2">Enter your WhatsApp mobile number to check Papa ji&apos;s morning progress.</p>
      {step === "phone" ? (
        <div className="mt-6 space-y-4">
          <label className="block text-body font-bold" htmlFor="login-phone">
            WhatsApp number
            <span className="mt-1 flex min-h-14 overflow-hidden rounded-btn border border-rule">
              <span className="flex items-center bg-paper-2 px-4 font-mono text-elder tabular-nums">+91</span>
              <input
                id="login-phone"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="min-h-14 w-full bg-sheet px-4 text-elder focus-visible:outline-none"
              />
            </span>
          </label>
          {error ? <p className="rounded-tile bg-laal-50 px-3 py-2 text-body text-laal" role="alert">{error}</p> : null}
          <button type="button" disabled={busy || digits.length !== 10} onClick={() => void send()} className={`${btn} flex min-h-14 w-full items-center justify-center gap-2 rounded-btn bg-terracotta text-body font-bold text-sheet disabled:opacity-50`}>
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
            {busy ? "Sending OTP on WhatsApp…" : "Send WhatsApp OTP"}
          </button>
        </div>
      ) : (
        <OtpStep
          otp={otp}
          setOtp={setOtp}
          busy={busy}
          error={error}
          resendIn={resendIn}
          onResend={() => void send()}
          onSubmit={(code) => void verify(code)}
          submitLabel="Verify & Open Rohit's Dashboard"
        />
      )}
      <div className="my-6 flex items-center gap-3 text-caption text-ink-3">
        <span className="h-px flex-1 bg-rule" />
        or
        <span className="h-px flex-1 bg-rule" />
      </div>
      <GoogleSignInButton onProfile={() => undefined} />
      <p className="mt-6 text-center text-body text-ink-2">
        New to Sahara?{" "}
        <Link href="/signup" className="font-bold text-terracotta underline-offset-4 hover:underline">
          Set up 7:15 AM calls
        </Link>
      </p>
      <p className="mt-4 text-caption text-ink-3">Exercise companion, not a doctor (doctor nahi).</p>
    </div>
  );
}

const DRAFT_KEY = "sahara-signup-draft";

type Draft = {
  rohitName: string;
  rohitCity: string;
  rohitPhone: string;
  otp: string;
  elderName: string;
  salutation: string;
  elderCity: string;
  elderPhone: string;
  language: string;
  callTime: string;
  emergency: string;
  note: string;
};

const EMPTY: Draft = {
  rohitName: "Rohit Prasad",
  rohitCity: "Bengaluru",
  rohitPhone: "",
  otp: "",
  elderName: "Shyam Sundar Prasad",
  salutation: "Papa ji",
  elderCity: "Indore",
  elderPhone: "",
  language: "hi",
  callTime: "07:15",
  emergency: "Rohit Prasad",
  note: "",
};

const draftListeners = new Set<() => void>();

function readDraftRaw() {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}

function subscribeDraft(listener: () => void) {
  draftListeners.add(listener);
  return () => draftListeners.delete(listener);
}

function writeDraft(next: Draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
  } catch {
    /* private mode */
  }
  draftListeners.forEach((listener) => listener());
}

function parseDraft(raw: string): Draft {
  if (!raw) return EMPTY;
  try {
    return { ...EMPTY, ...(JSON.parse(raw) as Partial<Draft>) };
  } catch {
    return EMPTY;
  }
}

export function HydrogenSignup() {
  const [step, setStep] = useState(1);
  const rawDraft = useSyncExternalStore(subscribeDraft, readDraftRaw, () => "");
  const draft = useMemo(() => parseDraft(rawDraft), [rawDraft]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);

  const update = (patch: Partial<Draft>) => {
    writeDraft({ ...draft, ...patch });
  };

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = window.setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => window.clearTimeout(id);
  }, [resendIn]);

  const digits = draft.rohitPhone.replace(/\D/g, "").slice(-10);
  const image =
    step === 1
      ? "/media/gemini/rohit-family-connect.jpg"
      : step === 2
        ? "/media/gemini/hero-papaji-veranda.jpg"
        : "/media/gemini/dr-neha-mehta.jpg";
  const alt =
    step === 1
      ? "Rohit connecting with Papa ji from Bengaluru"
      : step === 2
        ? "Papa ji on the veranda in Indore"
        : "Dr. Neha Mehta, who designs the mobility routine";

  const send = async () => {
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
    if (draft.otp.replace(/\D/g, "").length !== 6) {
      setError("Enter the 6-digit WhatsApp code from step 1.");
      setStep(1);
      return;
    }
    setBusy(true);
    try {
      const { res, data } = await postJson("/api/auth/signup", {
        name: draft.rohitName.trim() || "Rohit Prasad",
        phone: digits,
        otp: draft.otp.replace(/\D/g, ""),
        role: "family",
        uiLocale: "en-IN",
      });
      if (!res.ok) {
        if (res.status === 409) {
          const login = await postJson("/api/auth/login", {
            phone: digits,
            otp: draft.otp.replace(/\D/g, ""),
            uiLocale: "en-IN",
          });
          if (login.res.ok) {
            window.location.href = login.data.redirect || "/family";
            return;
          }
        }
        throw new Error(data.error || "Could not activate morning calls. Try the code again.");
      }
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
      window.location.href = data.redirect || "/family";
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const prompt =
    step === 1
      ? {
          roman: "Namaste Rohit ji, chaliye Papa ji ke liye subah ka routine set karte hain.",
          dev: "नमस्ते रोहित जी, चलिए पापा जी के लिए सुबह का रूटीन सेट करते हैं।",
        }
      : step === 2
        ? {
            roman: "Main Papa ji ko har subah 7:15 baje unki pasand ki bhasha mein phone karungi.",
            dev: "मैं पापा जी को हर सुबह 7:15 बजे उनकी पसंद की भाषा में फ़ोन करूँगी।",
          }
        : {
            roman: "Sab taiyaar hai. Kal subah 7:15 baje pehli call hogi.",
            dev: "सब तैयार है। कल सुबह 7:15 बजे पहली कॉल होगी।",
          };

  return (
    <AuthSplit image={image} imageAlt={alt} prompt={prompt}>
      <div className="rounded-card border border-rule bg-sheet p-6 shadow-warm md:p-8">
        <SaharaBrandMark />
        <p className="mt-6 text-caption font-bold tracking-wide text-terracotta">Step {step} of 3</p>
        <div className="mt-2 h-2 overflow-hidden rounded-pill bg-paper-2" aria-hidden>
          <div className="h-full bg-terracotta" style={{ width: `${(step / 3) * 100}%` }} />
        </div>
        {step === 1 ? (
          <div className="mt-6 space-y-4">
            <h1 className="font-display text-h3 font-semibold">Family account</h1>
            <label className="block text-body font-bold">
              Full name
              <input className={field} value={draft.rohitName} onChange={(e) => update({ rohitName: e.target.value })} />
            </label>
            <label className="block text-body font-bold">
              City
              <input className={field} value={draft.rohitCity} onChange={(e) => update({ rohitCity: e.target.value })} />
            </label>
            <label className="block text-body font-bold">
              WhatsApp number
              <span className="mt-1 flex min-h-14 overflow-hidden rounded-btn border border-rule">
                <span className="flex items-center bg-paper-2 px-4 font-mono text-elder tabular-nums">+91</span>
                <input
                  inputMode="numeric"
                  className="min-h-14 w-full bg-sheet px-4 text-elder focus-visible:outline-none"
                  value={draft.rohitPhone}
                  onChange={(e) => update({ rohitPhone: e.target.value })}
                  placeholder="98765 43210"
                />
              </span>
            </label>
            <button type="button" disabled={busy} onClick={() => void send()} className={`${btn} min-h-14 w-full rounded-btn bg-terracotta text-body font-bold text-sheet disabled:opacity-50`}>
              {busy ? "Sending OTP on WhatsApp…" : "Send WhatsApp OTP"}
            </button>
            <OtpBoxes
              value={draft.otp}
              onChange={(otp) => update({ otp })}
              label="WhatsApp code"
            />
            <p className="text-caption text-ink-3">{resendIn > 0 ? `Resend in ${resendIn}s` : "You can resend the code if it does not arrive."}</p>
            {resendIn === 0 ? (
              <button type="button" onClick={() => void send()} className="text-body font-bold text-terracotta">
                Resend WhatsApp OTP
              </button>
            ) : null}
            <GoogleSignInButton onProfile={(name) => update({ rohitName: name })} />
          </div>
        ) : null}
        {step === 2 ? (
          <div className="mt-6 space-y-4">
            <h1 className="font-display text-h3 font-semibold">Papa ji&apos;s call</h1>
            <label className="block text-body font-bold">
              Elder name
              <input className={field} value={draft.elderName} onChange={(e) => update({ elderName: e.target.value })} />
            </label>
            <label className="block text-body font-bold">
              What Sahara calls them
              <input className={field} value={draft.salutation} onChange={(e) => update({ salutation: e.target.value })} />
            </label>
            <label className="block text-body font-bold">
              City
              <input className={field} value={draft.elderCity} onChange={(e) => update({ elderCity: e.target.value })} />
            </label>
            <label className="block text-body font-bold">
              Phone (keypad phone is welcome)
              <input className={field} inputMode="tel" value={draft.elderPhone} onChange={(e) => update({ elderPhone: e.target.value })} />
            </label>
            <label className="block text-body font-bold">
              Language
              <select className={field} value={draft.language} onChange={(e) => update({ language: e.target.value })}>
                {CALL_LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend className="text-body font-bold">Morning call time</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {["06:30", "07:00", "07:15", "07:30", "08:00"].map((time) => (
                  <button
                    key={time}
                    type="button"
                    onClick={() => update({ callTime: time })}
                    className={`${btn} min-h-14 rounded-pill px-4 font-mono text-body tabular-nums ${
                      draft.callTime === time ? "bg-terracotta text-sheet" : "border border-rule bg-paper"
                    }`}
                    aria-pressed={draft.callTime === time}
                  >
                    {time}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="block text-body font-bold">
              Emergency contact
              <input className={field} value={draft.emergency} onChange={(e) => update({ emergency: e.target.value })} />
            </label>
          </div>
        ) : null}
        {step === 3 ? (
          <div className="mt-6 space-y-4">
            <h1 className="font-display text-h3 font-semibold">Mobility & safety</h1>
            <p className="rounded-tile bg-paper-2 p-4 text-body">
              Dr. Neha Mehta · Week-3 Knee & Mobility. Key 9 or saying &quot;Ruko&quot; pauses immediately.
            </p>
            <label className="block text-body font-bold">
              A warm welcome note from Rohit for Papa ji&apos;s first call
              <textarea className={`${field} min-h-28 py-3`} value={draft.note} onChange={(e) => update({ note: e.target.value })} />
            </label>
            <WelcomeNote onText={(note) => update({ note })} />
          </div>
        ) : null}
        {error ? <p className="mt-4 text-caption text-laal" role="alert">{error}</p> : null}
        {busy && step === 3 ? (
          <p className="mt-3 text-body text-ink-2">Scheduling Papa ji&apos;s 7:15 AM call & saving Dr. Neha Mehta&apos;s routine…</p>
        ) : null}
        <div className="mt-6 flex gap-3">
          {step > 1 ? (
            <button type="button" onClick={() => setStep((s) => s - 1)} className={`${btn} min-h-14 flex-1 rounded-btn border border-rule text-body font-bold`}>
              Back
            </button>
          ) : null}
          {step < 3 ? (
            <button
              type="button"
              disabled={step === 1 && draft.otp.replace(/\D/g, "").length !== 6}
              onClick={() => {
                if (step === 1 && draft.otp.replace(/\D/g, "").length !== 6) return;
                setStep((s) => s + 1);
              }}
              className={`${btn} min-h-14 flex-1 rounded-btn bg-terracotta text-body font-bold text-sheet disabled:opacity-50`}
            >
              Continue
            </button>
          ) : (
            <button type="button" disabled={busy} onClick={() => void activate()} className={`${btn} min-h-14 flex-1 rounded-btn bg-terracotta text-body font-bold text-sheet disabled:opacity-50`}>
              Activate 7:15 AM Calls
            </button>
          )}
        </div>
        <p className="mt-4 text-center text-body">
          <Link href="/login" className="font-bold text-terracotta">
            Already have an account? Family Sign In
          </Link>
        </p>
        <p className="mt-4 text-caption text-ink-3">Exercise companion, not a doctor (doctor nahi).</p>
      </div>
    </AuthSplit>
  );
}

function WelcomeNote({ onText }: { onText: (text: string) => void }) {
  const [listening, setListening] = useState(false);
  const start = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRec;
      webkitSpeechRecognition?: new () => SpeechRec;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      onText("");
      return;
    }
    const rec = new Ctor();
    rec.lang = "en-IN";
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript ?? "";
      if (text) onText(text);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };
  return (
    <button type="button" onClick={start} className={`${btn} min-h-14 rounded-btn border border-rule px-4 text-body font-bold`}>
      {listening ? "Listening…" : "Record a welcome note"}
    </button>
  );
}

type SpeechRec = {
  lang: string;
  start: () => void;
  onresult: ((ev: { results?: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
};

function OtpStep({
  otp,
  setOtp,
  busy,
  error,
  resendIn,
  onResend,
  onSubmit,
  submitLabel,
}: {
  otp: string;
  setOtp: (v: string) => void;
  busy: boolean;
  error: string | null;
  resendIn: number;
  onResend: () => void;
  onSubmit: (code: string) => void;
  submitLabel: string;
}) {
  return (
    <div className="mt-6 space-y-4">
      <OtpBoxes value={otp} onChange={setOtp} onComplete={onSubmit} label="WhatsApp one-time code" />
      {error ? <p className="rounded-tile bg-laal-50 px-3 py-2 text-body text-laal" role="alert">{error}</p> : null}
      <button type="button" disabled={busy || otp.length !== 6} onClick={() => onSubmit(otp)} className={`${btn} flex min-h-14 w-full items-center justify-center rounded-btn bg-terracotta text-body font-bold text-sheet disabled:opacity-50`}>
        {busy ? "Checking WhatsApp code…" : submitLabel}
      </button>
      <button type="button" disabled={resendIn > 0} onClick={onResend} className="text-body font-bold text-terracotta disabled:opacity-50">
        {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend WhatsApp OTP"}
      </button>
    </div>
  );
}

function OtpBoxes({
  value,
  onChange,
  onComplete,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (code: string) => void;
  label: string;
}) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const chars = Array.from({ length: 6 }, (_, i) => value[i] ?? "");
  const write = useCallback(
    (next: string) => {
      const clean = next.replace(/\D/g, "").slice(0, 6);
      onChange(clean);
      if (clean.length === 6) onComplete?.(clean);
    },
    [onChange, onComplete],
  );
  return (
    <div>
      <p className="text-body font-bold" id="otp-label">
        {label}
      </p>
      <div className="mt-2 flex gap-2" role="group" aria-labelledby="otp-label">
        {chars.map((ch, i) => (
          <input
            key={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            aria-label={`Digit ${i + 1}`}
            value={ch}
            className="h-14 w-12 rounded-btn border border-rule bg-sheet text-center font-mono text-title tabular-nums focus-visible:outline-none focus-visible:shadow-focus"
            onPaste={(e) => {
              e.preventDefault();
              write(e.clipboardData.getData("text"));
            }}
            onChange={(e) => {
              const digit = e.target.value.replace(/\D/g, "").slice(-1);
              const next = `${value.slice(0, i)}${digit}${value.slice(i + 1)}`.replace(/\D/g, "").slice(0, 6);
              onChange(next);
              if (digit && refs.current[i + 1]) refs.current[i + 1]?.focus();
              if (next.length === 6) onComplete?.(next);
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !chars[i] && refs.current[i - 1]) refs.current[i - 1]?.focus();
              if (e.key === "Enter" && value.length === 6) onComplete?.(value);
            }}
          />
        ))}
      </div>
    </div>
  );
}

function AuthSplit({
  image,
  imageAlt,
  quote,
  quoteBy,
  prompt,
  children,
}: {
  image: string;
  imageAlt: string;
  quote?: string;
  quoteBy?: string;
  prompt?: { roman: string; dev: string };
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-paper text-ink">
      <PaperGrain />
      <div className="relative z-10 mx-auto grid min-h-screen max-w-[1240px] items-center gap-8 px-5 py-8 md:px-8 lg:grid-cols-2">
        <aside className="space-y-5">
          <div className="relative aspect-[4/5] overflow-hidden rounded-card border border-rule shadow-warm lg:aspect-[4/5]">
            <Image src={image} alt={imageAlt} fill className="object-cover" sizes="(min-width: 1024px) 560px, 100vw" priority />
          </div>
          {quote ? (
            <blockquote className="text-lead text-ink">
              “{quote}”
              {quoteBy ? <footer className="mt-2 text-body font-bold text-ink-2">— {quoteBy}</footer> : null}
            </blockquote>
          ) : null}
          <BilingualLine
            roman={prompt?.roman ?? "Aapka parivaar surakshit haathon mein hai."}
            devanagari={prompt?.dev ?? "आपका परिवार सुरक्षित हाथों में है।"}
            romanClassName="text-elder font-bold"
          />
          <div className="rounded-tile bg-wa-chat p-4" aria-label="WhatsApp thread">
            <p className="rounded-tile bg-wa-header px-3 py-2 text-body font-bold text-white">Sahara · Papa ji</p>
            <p className="anim-msg mt-3 max-w-[90%] rounded-tile bg-wa-in px-3 py-2 text-body text-ink">
              Papa ji finished arm raises. Knee felt light.
              <span className="ml-2 text-wa-tick" aria-label="Read">✓✓</span>
            </p>
            <p className="anim-msg mt-2 ml-auto max-w-[90%] rounded-tile bg-wa-out px-3 py-2 text-body text-ink" style={{ animationDelay: "700ms" }}>
              Thank you. I will call Papa ji this evening.
              <span className="ml-2 text-wa-tick" aria-label="Read">✓✓</span>
            </p>
          </div>
        </aside>
        <main>{children}</main>
      </div>
    </div>
  );
}
