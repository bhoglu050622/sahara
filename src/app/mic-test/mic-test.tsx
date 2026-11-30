"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { micPermissionState, openMic, releaseMic, startStt, sttImplementation, type MicPermission, type SttSession } from "@/lib/client/stt";

interface LogLine {
  at: string;
  text: string;
  tone?: "ok" | "err" | "muted";
}

interface Env {
  secure: boolean;
  impl: string;
  synth: boolean;
  voices: string[];
  ua: string;
  online: boolean;
}

const stamp = () => new Date().toLocaleTimeString("en-IN", { hour12: false });

function Row({ k, v, bad }: { k: string; v: string; bad?: boolean }) {
  return (
    <div className="flex justify-between gap-4 border-b border-[#E8DFD3] py-2 text-sm last:border-0">
      <span className="text-[#6B5E50]">{k}</span>
      <span className={bad ? "text-right font-semibold text-[#B42318]" : "text-right font-medium"}>{v}</span>
    </div>
  );
}

export function MicTest() {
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

  const add = (text: string, tone?: LogLine["tone"]) => setLog((l) => [...l.slice(-80), { at: stamp(), text, tone }]);

  const refreshDevices = async () => {
    try {
      const list = await navigator.mediaDevices?.enumerateDevices();
      setDevices((list ?? []).filter((d) => d.kind === "audioinput").map((d) => d.label || "(name hidden until mic is allowed)"));
    } catch {
      setDevices([]);
    }
  };

  useEffect(() => {
    const readVoices = () =>
      typeof window !== "undefined" && "speechSynthesis" in window
        ? window.speechSynthesis
            .getVoices()
            .filter((v) => /^(hi|en-IN)/i.test(v.lang.replace("_", "-")))
            .map((v) => `${v.name} (${v.lang})${v.localService ? "" : " · online"}`)
        : [];
    const fill = () =>
      setEnv({
        secure: window.isSecureContext,
        impl: sttImplementation(),
        synth: "speechSynthesis" in window,
        voices: readVoices(),
        ua: navigator.userAgent,
        online: navigator.onLine,
      });
    // Browser capabilities only exist after mount (the server render has no window).
    fill();
    window.speechSynthesis?.addEventListener?.("voiceschanged", fill);
    void micPermissionState().then(setPerm);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refreshDevices();
    let status: PermissionStatus | null = null;
    navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then((s) => {
        status = s;
        s.onchange = () => setPerm(s.state as MicPermission);
      })
      .catch(() => {});
    return () => {
      window.speechSynthesis?.removeEventListener?.("voiceschanged", fill);
      if (status) status.onchange = null;
      sttRef.current?.abort();
      meterStop.current?.();
    };
  }, []);

  const startMeter = async () => {
    sttRef.current?.abort();
    meterStop.current?.();
    setPeak(0);
    add("getUserMedia({audio:true}) …");
    let stream: MediaStream;
    try {
      stream = await openMic({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (err) {
      const e = err as DOMException;
      setLastError(`${e.name}: ${e.message}`);
      add(`getUserMedia failed: ${e.name} — ${e.message}`, "err");
      void micPermissionState().then(setPerm);
      return;
    }
    const track = stream.getAudioTracks()[0];
    add(`Mic opened: "${track?.label || "unknown device"}" · muted=${track?.muted} · state=${track?.readyState}`, "ok");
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
      const rms = Math.sqrt(sum / buf.length);
      const pct = Math.min(100, Math.round(rms * 400));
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
      add(maxSeen < 3 ? `Level test done: peak ${maxSeen}% — the mic is giving SILENCE (wrong input device or muted).` : `Level test done: peak ${maxSeen}% — the mic hears sound.`, maxSeen < 3 ? "err" : "ok");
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
    add(`recognition.start() lang=${lang} (${sttImplementation()})`);
    sttRef.current = startStt(
      {
        onStart: () => add("start — recognizer running", "muted"),
        onAudioStart: () => add("audiostart — microphone opened", "ok"),
        onSound: () => add("soundstart — sound detected", "ok"),
        onInterim: (t) => setInterim(t),
        onFinal: (r) => {
          setFinalText(r.text);
          add(`FINAL: "${r.text}"${r.confidence ? ` (confidence ${r.confidence.toFixed(2)})` : ""}`, "ok");
        },
        onLangFallback: (from, to) => add(`${from} not supported → retrying in ${to}`, "err"),
        onError: (code, l) => {
          setLastError(code);
          add(`ERROR: ${code} (lang ${l})`, "err");
        },
        onEnd: ({ gotFinal, lang: l }) => {
          add(`end — ${gotFinal ? "got a result" : "no result"} (lang ${l})`, "muted");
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
    if (!("speechSynthesis" in window)) return add("speechSynthesis not available", "err");
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance("नमस्ते, मैं सहारा हूँ। क्या आप मुझे सुन पा रहे हैं?");
    u.lang = "hi-IN";
    const hi = synth.getVoices().find((v) => v.lang.replace("_", "-").toLowerCase().startsWith("hi"));
    if (hi) u.voice = hi;
    u.onstart = () => add(`TTS start (${hi ? hi.name : "default voice"})`, "muted");
    u.onend = () => add("TTS end", "muted");
    u.onerror = (e) => add(`TTS error: ${(e as SpeechSynthesisErrorEvent).error}`, "err");
    synth.speak(u);
  };

  const report = () =>
    [
      `Sahara mic test · ${new Date().toString()}`,
      `URL: ${typeof location !== "undefined" ? location.href : ""}`,
      `Browser: ${env?.ua}`,
      `Secure context: ${env?.secure} · online: ${env?.online}`,
      `Speech recognition: ${env?.impl}`,
      `Speech synthesis: ${env?.synth} · Hindi/en-IN voices: ${env?.voices.join("; ") || "none"}`,
      `Mic permission: ${perm}`,
      `Mic inputs: ${devices.join("; ") || "none listed"}`,
      `Level peak: ${peak}%`,
      `Last error: ${lastError ?? "none"}`,
      `Last transcript: ${finalText || interim || "(none)"}`,
      "Log:",
      ...log.map((l) => `  ${l.at} ${l.text}`),
    ].join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(report());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      add("Could not copy; select the log text instead.", "err");
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-2xl bg-[#FAF6F1] px-4 py-8 text-[#2A2118]">
      <div className="flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">Mic test · माइक टेस्ट</h1>
        <Link href="/" className="text-sm text-[#0D7C66] underline">
          Sahara home
        </Link>
      </div>
      <p className="mt-2 text-sm text-[#6B5E50]">
        Checks whether this browser can hear you. No login needed. Use Chrome. Tap a button, speak, then copy the report and send it to us.
      </p>

      <section className="mt-6 rounded-2xl bg-white p-4 ring-1 ring-[#E8DFD3]">
        <h2 className="mb-1 font-semibold">This browser</h2>
        {env ? (
          <>
            <Row k="Secure page (https)" v={env.secure ? "yes" : "NO"} bad={!env.secure} />
            <Row k="Speech recognition" v={env.impl === "none" ? "NOT SUPPORTED — use Chrome" : env.impl} bad={env.impl === "none"} />
            <Row k="Speech synthesis" v={env.synth ? "yes" : "no"} bad={!env.synth} />
            <Row k="Hindi / Indian English voices" v={env.voices.length ? String(env.voices.length) : "none installed"} />
            <Row k="Mic permission" v={perm} bad={perm === "denied"} />
            <Row k="Mic inputs" v={devices.length ? devices.join(" · ") : "none found"} bad={!devices.length} />
            <Row k="Online" v={env.online ? "yes" : "NO (Chrome speech needs internet)"} bad={!env.online} />
          </>
        ) : (
          <p className="text-sm">Checking…</p>
        )}
      </section>

      <section className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-[#E8DFD3]">
        <h2 className="font-semibold">1 · Does the mic pick up sound?</h2>
        <p className="mt-1 text-sm text-[#6B5E50]">Tap, then talk for a few seconds. The bar should jump when you speak.</p>
        <button type="button" onClick={() => (meterOn ? meterStop.current?.() : void startMeter())} className="mt-3 min-h-12 rounded-xl bg-[#0D7C66] px-5 font-medium text-white">
          {meterOn ? "Stop level test" : "Test mic level"}
        </button>
        <div className="mt-3 h-4 w-full overflow-hidden rounded-full bg-[#EFE7DC]" aria-label="Mic level">
          <div className="h-full bg-[#0D7C66] transition-[width] duration-75" style={{ width: `${level}%` }} />
        </div>
        <p className="mt-1 text-xs text-[#6B5E50]">Peak: {peak}%</p>
      </section>

      <section className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-[#E8DFD3]">
        <h2 className="font-semibold">2 · Does speech recognition hear words?</h2>
        <p className="mt-1 text-sm text-[#6B5E50]">Tap a button and say “haan”, “nahi” or “mera ghutna dard kar raha hai”.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => listen("hi-IN")} disabled={!!listening} className="min-h-14 rounded-xl bg-[#0D7C66] px-5 text-lg font-semibold text-white disabled:opacity-50">
            बोलिए (Hindi)
          </button>
          <button type="button" onClick={() => listen("en-IN")} disabled={!!listening} className="min-h-14 rounded-xl bg-[#2A2118] px-5 text-lg font-semibold text-white disabled:opacity-50">
            Speak (English)
          </button>
          {listening && (
            <button type="button" onClick={() => sttRef.current?.stop()} className="min-h-14 rounded-xl border border-[#2A2118] px-5 font-medium">
              Done speaking
            </button>
          )}
        </div>
        <div className="mt-3 min-h-16 rounded-xl bg-[#FAF6F1] p-3" aria-live="polite">
          {listening && <p className="text-xs font-medium text-[#0D7C66]">Listening in {listening}…</p>}
          <p className="text-lg">{finalText || interim || <span className="text-[#9A8B7A]">Transcript appears here</span>}</p>
          {lastError && <p className="mt-1 font-mono text-sm text-[#B42318]">Error: {lastError}</p>}
        </div>
      </section>

      <section className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-[#E8DFD3]">
        <h2 className="font-semibold">3 · Can you hear Sahara?</h2>
        <button type="button" onClick={speakTest} className="mt-3 min-h-12 rounded-xl border border-[#0D7C66] px-5 font-medium text-[#0D7C66]">
          Play a Hindi test line
        </button>
      </section>

      <section className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-[#E8DFD3]">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Event log</h2>
          <button type="button" onClick={() => void copy()} className="rounded-lg bg-[#2A2118] px-3 py-1.5 text-sm text-white">
            {copied ? "Copied" : "Copy report"}
          </button>
        </div>
        <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap text-xs leading-relaxed" data-testid="mic-log">
          {log.length
            ? log.map((l, i) => (
                <span key={i} className={l.tone === "err" ? "text-[#B42318]" : l.tone === "ok" ? "text-[#0D7C66]" : l.tone === "muted" ? "text-[#9A8B7A]" : ""}>
                  {l.at} {l.text}
                  {"\n"}
                </span>
              ))
            : "Nothing yet."}
        </pre>
      </section>

      <section className="mt-4 rounded-2xl bg-[#FFF4D6] p-4 text-sm leading-relaxed">
        <h2 className="font-semibold">If it doesn&apos;t hear you</h2>
        <ul className="mt-1 list-disc pl-5">
          <li><b>not-allowed</b>: click the icon left of the address bar → Microphone → Allow, then reload.</li>
          <li><b>audio-capture</b> or <b>NotAllowedError</b> right away: Mac System Settings → Privacy &amp; Security → Microphone → turn on Google Chrome, then quit and reopen Chrome.</li>
          <li><b>Peak stays 0%</b> or <b>no-speech</b>: Chrome is using a silent input (ManyCam, VB-Cable, Wonder Speaker). Open chrome://settings/content/microphone and pick “MacBook Pro Microphone”.</li>
          <li><b>network</b>: Chrome&apos;s speech service is blocked; turn off VPN or switch network.</li>
        </ul>
      </section>
    </main>
  );
}
