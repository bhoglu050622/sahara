"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { MarketingHeader } from "@/components/marketing-header";
import { useI18n } from "@/components/i18n-provider";
import { useDebug } from "@/lib/debug";
import { micPermissionState, openMic, releaseMic, startStt, sttImplementation, type MicPermission, type SttSession } from "@/lib/client/stt";
import { cn } from "@/lib/utils";

interface LogLine {
  at: string;
  text: string;
  tone?: "ok" | "err" | "muted";
}

interface Env {
  secure: boolean;
  sttOk: boolean;
  synth: boolean;
  voiceCount: number;
  online: boolean;
}

function Row({ k, v, bad }: { k: string; v: string; bad?: boolean }) {
  return (
    <div className="flex justify-between gap-4 border-b border-rule py-2 text-small last:border-0">
      <span className="text-ink-3">{k}</span>
      <span className={cn("text-right font-medium", bad && "font-semibold text-laal-600")}>{v}</span>
    </div>
  );
}

export function MicTest() {
  const debug = useDebug();
  const { t } = useI18n();
  const [env, setEnv] = useState<Env | null>(null);
  const [perm, setPerm] = useState<MicPermission>("unknown");
  const [devices, setDevices] = useState<string[]>([]);
  const [level, setLevel] = useState(0);
  const [peak, setPeak] = useState(0);
  const [meterOn, setMeterOn] = useState(false);
  const [listening, setListening] = useState<string | null>(null);
  const [interim, setInterim] = useState("");
  const [finalText, setFinalText] = useState("");
  const [lastError, setLastError] = useState<string | null>(null);
  const [log, setLog] = useState<LogLine[]>([]);
  const [copied, setCopied] = useState(false);
  const sttRef = useRef<SttSession | null>(null);
  const meterStop = useRef<(() => void) | null>(null);

  const stamp = () =>
    new Date().toLocaleTimeString("en-IN", { hour12: false, timeZone: "Asia/Kolkata" });

  const add = (text: string, tone?: LogLine["tone"]) => {
    if (!debug) return;
    setLog((l) => [...l.slice(-80), { at: stamp(), text, tone }]);
  };

  const sanitizeDeviceLabel = (label: string) => {
    if (debug) return label;
    return label.replace(/^Fake\s+/i, "").replace(/\(.*SpeechRecognition.*\)/i, "").trim() || t("mic.inputs");
  };

  const refreshDevices = async () => {
    try {
      const list = await navigator.mediaDevices?.enumerateDevices();
      setDevices(
        (list ?? [])
          .filter((d) => d.kind === "audioinput")
          .map((d) => sanitizeDeviceLabel(d.label || t("mic.inputsHidden"))),
      );
    } catch {
      setDevices([]);
    }
  };

  useEffect(() => {
    const fill = () =>
      setEnv({
        secure: window.isSecureContext,
        sttOk: sttImplementation() !== "none",
        synth: "speechSynthesis" in window,
        voiceCount:
          typeof window !== "undefined" && "speechSynthesis" in window
            ? window.speechSynthesis.getVoices().filter((v) => /^(hi|en-IN)/i.test(v.lang.replace("_", "-"))).length
            : 0,
        online: navigator.onLine,
      });
    fill();
    window.speechSynthesis?.addEventListener?.("voiceschanged", fill);
    void micPermissionState().then((p) => {
      setPerm(p);
      void refreshDevices();
    });
    return () => {
      window.speechSynthesis?.removeEventListener?.("voiceschanged", fill);
      sttRef.current?.abort();
      meterStop.current?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debug]);

  const heardOk = peak >= 3 || Boolean(finalText.trim());

  const permLabel =
    perm === "granted" ? t("mic.permGranted") : perm === "denied" ? t("mic.permDenied") : t("mic.permUnknown");

  const inputsSummary = debug
    ? devices.length
      ? devices.join(" · ")
      : t("mic.inputsHidden")
    : devices.length
      ? t("mic.inputsFound").replace("{count}", String(devices.length))
      : t("mic.inputsHidden");

  const startMeter = async () => {
    sttRef.current?.abort();
    meterStop.current?.();
    setPeak(0);
    let stream: MediaStream;
    try {
      stream = await openMic({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (err) {
      const e = err as DOMException;
      setLastError(`${e.name}: ${e.message}`);
      add(`getUserMedia failed: ${e.name}`, "err");
      void micPermissionState().then(setPerm);
      return;
    }
    void micPermissionState().then(setPerm);
    void refreshDevices();
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    void ctx.resume();
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    src.connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    let raf = 0;
    let maxSeen = 0;
    const tick = () => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      const pct = Math.min(100, Math.round(Math.sqrt(sum / buf.length) * 400));
      maxSeen = Math.max(maxSeen, pct);
      setLevel(pct);
      setPeak(maxSeen);
      raf = requestAnimationFrame(tick);
    };
    tick();
    setMeterOn(true);
    const timer = setTimeout(() => stop(), 6000);
    const stop = () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      void ctx.close().catch(() => {});
      releaseMic(stream);
      setMeterOn(false);
      setLevel(0);
      meterStop.current = null;
      add(`Level peak ${maxSeen}%`, maxSeen < 3 ? "err" : "ok");
    };
    meterStop.current = stop;
  };

  const listen = (lang: "hi-IN" | "en-IN") => {
    meterStop.current?.();
    sttRef.current?.abort();
    window.speechSynthesis?.cancel();
    setInterim("");
    setFinalText("");
    setLastError(null);
    setListening(lang);
    sttRef.current = startStt(
      {
        onInterim: (tx) => setInterim(tx),
        onFinal: (r) => setFinalText(r.text),
        onError: (code) => setLastError(code),
        onEnd: () => {
          setListening(null);
          sttRef.current = null;
          void micPermissionState().then(setPerm);
        },
      },
      lang,
      lang === "hi-IN" ? "en-IN" : "hi-IN",
    );
  };

  const speakTest = () => {
    if (!("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance("नमस्ते, मैं सहारा हूँ। क्या आप मुझे सुन पा रहे हैं?");
    u.lang = "hi-IN";
    synth.speak(u);
  };

  const copy = async () => {
    const body = `peak=${peak}% transcript=${finalText || interim || ""} permission=${perm}`;
    try {
      await navigator.clipboard.writeText(body);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <MarketingHeader showAuth={false} />
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        <header className="flex items-baseline justify-between gap-4">
          <h1 className="font-display text-h2 font-semibold">{t("mic.title")}</h1>
          <Link href="/" className="text-small font-semibold text-neem-800 underline">
            {t("mic.homeLink")}
          </Link>
        </header>
        <p className="mt-2 text-body text-ink-2">{t("mic.sub")}</p>

        {heardOk ? (
          <p className="mt-4 inline-flex items-center gap-2 rounded-md border border-neem-700/30 bg-neem-700/10 px-3 py-2 text-body font-semibold text-neem-800" data-testid="mic-hear-ok">
            <Check className="size-5 shrink-0" aria-hidden />
            {t("mic.hearOk")}
          </p>
        ) : null}

        <section className="mt-6 rounded-md border border-rule bg-sheet p-4">
          <h2 className="font-semibold">{t("mic.browserTitle")}</h2>
          {env ? (
            <div className="mt-2">
              <Row k={t("mic.secure")} v={env.secure ? t("mic.yes") : t("mic.no")} bad={!env.secure} />
              <Row k={t("mic.stt")} v={env.sttOk ? t("mic.yes") : t("mic.sttNone")} bad={!env.sttOk} />
              <Row k={t("mic.tts")} v={env.synth ? t("mic.yes") : t("mic.no")} bad={!env.synth} />
              <Row k={t("mic.voices")} v={env.voiceCount ? String(env.voiceCount) : "0"} />
              <Row k={t("mic.permission")} v={permLabel} bad={perm === "denied"} />
              <Row k={t("mic.inputs")} v={inputsSummary} bad={!devices.length} />
              <Row k={t("mic.online")} v={env.online ? t("mic.yes") : t("mic.no")} bad={!env.online} />
            </div>
          ) : (
            <p className="mt-2 text-small text-ink-2">{t("mic.checking")}</p>
          )}
        </section>

        <section className="mt-4 rounded-md border border-rule bg-sheet p-4">
          <h2 className="font-semibold">{t("mic.step1Title")}</h2>
          <p className="mt-1 text-small text-ink-2">{t("mic.step1Sub")}</p>
          <button
            type="button"
            onClick={() => (meterOn ? meterStop.current?.() : void startMeter())}
            className="mt-3 min-h-12 rounded-md bg-neem-700 px-5 font-semibold text-sheet"
          >
            {meterOn ? t("mic.step1Stop") : t("mic.step1Start")}
          </button>
          <div className="mt-3 h-4 w-full overflow-hidden rounded-full bg-paper-2" aria-label={t("mic.step1Title")}>
            <div className="h-full bg-neem-700 transition-[width] duration-75" style={{ width: `${level}%` }} />
          </div>
          <p className="mt-1 text-caption text-ink-3">
            {t("mic.peak")}: {peak}%
          </p>
        </section>

        <section className="mt-4 rounded-md border border-rule bg-sheet p-4">
          <h2 className="font-semibold">{t("mic.step2Title")}</h2>
          <p className="mt-1 text-small text-ink-2">{t("mic.step2Sub")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => listen("hi-IN")} disabled={!!listening} className="min-h-14 rounded-md bg-neem-700 px-5 text-lg font-semibold text-sheet disabled:opacity-50">
              {t("mic.step2Hindi")}
            </button>
            <button type="button" onClick={() => listen("en-IN")} disabled={!!listening} className="min-h-14 rounded-md bg-ink px-5 text-lg font-semibold text-sheet disabled:opacity-50">
              {t("mic.step2English")}
            </button>
            {listening ? (
              <button type="button" onClick={() => sttRef.current?.stop()} className="min-h-14 rounded-md border border-ink px-5 font-medium">
                {t("mic.step2Done")}
              </button>
            ) : null}
          </div>
          <div className="mt-3 min-h-16 rounded-md bg-paper p-3" aria-live="polite">
            {listening ? <p className="text-caption font-medium text-neem-800">{t("mic.listening")}</p> : null}
            <p className="text-elder">{finalText || interim || <span className="text-ink-3">{t("mic.transcriptPlaceholder")}</span>}</p>
            {lastError && debug ? <p className="mt-1 font-mono text-small text-laal-600">{lastError}</p> : null}
          </div>
        </section>

        <section className="mt-4 rounded-md border border-rule bg-sheet p-4">
          <h2 className="font-semibold">{t("mic.step3Title")}</h2>
          <button type="button" onClick={speakTest} className="mt-3 min-h-12 rounded-md border border-neem-700 px-5 font-semibold text-neem-800">
            {t("mic.step3Btn")}
          </button>
        </section>

        {debug ? (
          <section className="mt-4 rounded-md border border-rule bg-sheet p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{t("mic.logTitle")}</h2>
              <button type="button" onClick={() => void copy()} className="rounded-md bg-ink px-3 py-1.5 text-small text-sheet">
                {copied ? t("mic.copied") : t("mic.copyReport")}
              </button>
            </div>
            <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap text-caption leading-relaxed" data-testid="mic-log">
              {log.length ? log.map((l) => `${l.at} ${l.text}\n`).join("") : t("mic.logEmpty")}
            </pre>
          </section>
        ) : null}
      </main>
    </div>
  );
}