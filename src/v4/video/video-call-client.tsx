"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ClosedCaption,
  Cpu,
  Hand,
  Sparkles,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Signal,
  Video,
  VideoOff,
  MessageCircle,
  Footprints,
  CircleDashed,
} from "lucide-react";
import {
  API,
  CALM_CHECKIN_SECONDS,
  CAMERA_PRIVACY_LABEL,
  CAST,
  PAIN_HALT_THRESHOLD,
  V4_MEDIA,
  type VideoLang,
  type VideoSessionResponse,
} from "@/v4/contracts";
import { clipUrl } from "@/v4/video/demo-script";
import { emitV4Event } from "@/v4/video/events";
import { HudCrossfade, VideoHudMotionConfig } from "@/v4/video/hud-motion";
import {
  STOP_CLIP_PROMPT_ID,
  buildStop9Payload,
  measureStop9Latency,
  stopMediaSinks,
  withinStopBudget,
} from "@/v4/video/stop9";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { VoiceWaveform } from "@/components/hydrogen/voice-waveform";
import { PageTransition, PressSpring } from "@/components/ui/motion-primitives";
import { useArmRaisePose } from "@/hooks/use-arm-raise-pose";
import type { PostureCue } from "@/v4/video/mediapipe-pose";
import { useSafetyInterrupt, type SafetyTrigger } from "@/hooks/use-safety-interrupt";
import { useLiveCoach, type CoachMode } from "@/v4/live/use-live-coach";
import { detectLocale, detectSafety } from "@/v4/live/lang";
import { toSarvamCode } from "@/v4/live/languages";
import { HearingPill, LanguageBar } from "@/v4/video/ui/language-bar";
import { LiveCaptions } from "@/v4/video/ui/live-captions";
import { SafetyCalmCard } from "@/v4/video/ui/safety-calm-card";
import type { PainLevel } from "@/v4/live/tools";
import styles from "@/app/app/video-call/video-call.module.css";

type Phase = "idle" | "connecting" | "running" | "calm" | "pain" | "done";

const lang: VideoLang = "hi";
const TARGET_REPS = 8;

const NEXT_MOVES = [
  { title: "Seated knee lift", detail: "8 reps · both sides", icon: Footprints },
  { title: "Ankle circles", detail: "10 each way", icon: CircleDashed },
] as const;

const OFFLINE_CLIPS: Record<"kickoff" | "rep" | "resume" | "pain" | "end", string | null> = {
  kickoff: "exercise.intro",
  rep: "response.great",
  resume: "response.slow_pace",
  pain: "alert.stop_rest",
  end: "response.great",
};

function coachModeLabel(mode: CoachMode): string {
  if (mode === "gemini-4-live") return "Gemini Live";
  if (mode === "gemini-3.8-live") return "Gemini Live · backup";
  if (mode === "sarvam-fallback") return "Sahara voice · Sarvam";
  if (mode === "offline-clips") return "Offline voice";
  return "Connecting";
}

function clock(total: number) {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function painClass(level: "kam" | "thoda" | "bahut", active: boolean) {
  if (!active) return styles.painBtn;
  if (level === "bahut") return `${styles.painBtn} ${styles.painBtnSelectedLaal}`;
  return `${styles.painBtn} ${styles.painBtnSelectedNeem}`;
}

export function VideoCallClient() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [session, setSession] = useState<VideoSessionResponse | null>(null);
  const [rep, setRep] = useState(0);
  const [stop9Ms, setStop9Ms] = useState<number | null>(null);
  const [painLevel, setPainLevel] = useState<PainLevel | null>(null);
  const [modeLabel, setModeLabel] = useState<"demo" | "live">("demo");
  const [mediaPaused, setMediaPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [micOn, setMicOn] = useState(true);
  const [ccOn, setCcOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(false);
  const [armFlash, setArmFlash] = useState(false);
  const [stoppedAt, setStoppedAt] = useState("");
  const [connectError, setConnectError] = useState<string | null>(null);

  const companionIdleRef = useRef<HTMLVideoElement>(null);
  const companionSpeakRef = useRef<HTMLVideoElement>(null);
  const coachAudioRef = useRef<HTMLAudioElement>(null);
  const calmTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopArmRef = useRef<number | null>(null);
  const phaseRef = useRef<Phase>(phase);
  const repRef = useRef(0);
  const onStopRef = useRef<(trigger: SafetyTrigger, transcript?: string) => void>(() => undefined);
  const onPainRef = useRef<(level: PainLevel, where?: string) => void>(() => undefined);
  const onEndRef = useRef<(reason?: string) => void>(() => undefined);
  const onVoiceRepRef = useRef<(n?: number) => void>(() => undefined);
  const prevPoseReps = useRef(0);
  const poseVideoRef = useRef<HTMLVideoElement | null>(null);
  const poseCueRef = useRef<PostureCue | "off">("off");
  const sessionIdRef = useRef("pending");
  const painsRef = useRef<{ level: PainLevel; where?: string }[]>([]);
  const stopsRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const getTranscriptRef = useRef<() => { who: "papa" | "sahara"; text: string }[]>(() => []);
  const safetyRef = useRef<{ interrupt: (t: SafetyTrigger, transcript?: string) => void } | null>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const sessionId = session?.sessionId ?? "pending";
  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);
  const sessionLive = phase === "running" || phase === "calm" || phase === "pain";

  const coach = useLiveCoach({
    getVideo: () => poseVideoRef.current,
    onPain: (level, where) => onPainRef.current(level, where),
    onRep: (n) => onVoiceRepRef.current(n),
    onEnd: (reason) => onEndRef.current(reason),
    onUserSpeech: (text) => {
      if (phaseRef.current !== "running") return;
      // Deterministic, regex-only (<1 ms): stop words or severe pain in any of the 11 languages.
      const hit = detectSafety(text);
      if (hit.kind === "stop" || (hit.kind === "pain" && hit.severe)) {
        stopArmRef.current = performance.now();
        safetyRef.current?.interrupt(hit.kind === "stop" ? "keyword_ruko" : "pain_bahut", text.slice(0, 280));
      }
    },
    offlineClip: (event) => {
      const id = OFFLINE_CLIPS[event];
      return id ? clipUrl(lang, id) : null;
    },
  });
  const companionSpeaking = coach.speaking && !mediaPaused;
  useEffect(() => {
    getTranscriptRef.current = coach.getTranscript;
  }, [coach.getTranscript]);

  /** Family WhatsApp: session summary or immediate safety alert (server dry-runs unless explicitly enabled). */
  const postFamily = useCallback((kind: "summary" | "alert", alertReason?: "stop9" | "pain_bahut") => {
    const transcript = getTranscriptRef.current();
    const papaText = transcript.filter((l) => l.who === "papa").map((l) => l.text).join(" ");
    const started = startedAtRef.current;
    void fetch("/api/v4/live/summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        sessionId: sessionIdRef.current,
        kind,
        alertReason,
        lang: papaText ? detectLocale(papaText) : "hi",
        languages: [...new Set(transcript.filter((l) => l.who === "papa").map((l) => toSarvamCode(detectLocale(l.text))).filter(Boolean))].slice(0, 12),
        transcript,
        reps: repRef.current,
        target: TARGET_REPS,
        pains: painsRef.current.slice(-10),
        stops: stopsRef.current,
        minutes: started ? Math.max(1, Math.round((Date.now() - started) / 60000)) : undefined,
      }),
    }).catch(() => undefined);
  }, []);

  const clearTimers = useCallback(() => {
    if (calmTimerRef.current) clearInterval(calmTimerRef.current);
    calmTimerRef.current = null;
  }, []);

  const haltMedia = useCallback(() => {
    setMediaPaused(true);
    stopMediaSinks([coachAudioRef.current, companionIdleRef.current, companionSpeakRef.current]);
    clearTimers();
  }, [clearTimers]);

  const playStopClip = useCallback(() => {
    const audio = coachAudioRef.current;
    if (!audio) return;
    audio.src = clipUrl(lang, STOP_CLIP_PROMPT_ID);
    audio.volume = volume;
    void audio.play().catch(() => undefined);
  }, [volume]);

  const startCalmCheckin = useCallback(() => {
    setPhase("calm");
    let elapsedCalm = 0;
    calmTimerRef.current = setInterval(() => {
      elapsedCalm += 1;
      if (elapsedCalm >= CALM_CHECKIN_SECONDS) {
        clearTimers();
        setPhase("pain");
      }
    }, 1000);
  }, [clearTimers]);

  const runStop9 = useCallback(
    (channel: "button" | "keyboard" | "voice") => {
      const p = phaseRef.current;
      if (p !== "running" && p !== "calm" && p !== "idle" && p !== "connecting") return;
      const armed = stopArmRef.current ?? performance.now();
      // 1) cut Gemini audio instantly, 2) pre-rendered stop line, 3) Gemini is told to stay silent (inside hardStop).
      coach.hardStop();
      haltMedia();
      playStopClip();
      stopsRef.current += 1;
      postFamily("alert", "stop9");
      const latencyMs = measureStop9Latency(armed, performance.now());
      stopArmRef.current = null;
      setStop9Ms(latencyMs);
      setStoppedAt(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }));
      const payload = buildStop9Payload(latencyMs, channel === "voice" ? "keyboard" : channel, sessionIdRef.current);
      void emitV4Event({ type: "video.stop9", payload: { ...payload }, demo: modeLabel === "demo" });
      void emitV4Event({
        type: "guardrail.audit",
        payload: { ...payload, withinBudget: withinStopBudget(latencyMs) },
        demo: modeLabel === "demo",
      });
      void emitV4Event({
        type: "call.calm_checkin",
        payload: { sessionId: sessionIdRef.current, seconds: CALM_CHECKIN_SECONDS, reason: "stop9" },
        demo: modeLabel === "demo",
      });
      startCalmCheckin();
    },
    [coach, haltMedia, modeLabel, playStopClip, postFamily, startCalmCheckin],
  );

  useEffect(() => {
    onStopRef.current = (trigger) => {
      if (trigger === "keyword_ruko") runStop9("voice");
      else runStop9(trigger === "ui_stop_9" ? "button" : "keyboard");
    };
  }, [runStop9]);

  const safety = useSafetyInterrupt({
    active: phase === "running" || phase === "calm" || phase === "idle",
    // Gemini Live transcribes every language; the browser recogniser only backs it up in fallback.
    listen: phase === "running" && coach.status === "fallback",
    sessionId,
    getSinks: () => [coachAudioRef.current, companionIdleRef.current, companionSpeakRef.current],
    onStop: (trigger) => onStopRef.current(trigger),
  });

    useEffect(() => {
    safetyRef.current = safety;
  }, [safety]);

  useEffect(() => () => haltMedia(), [haltMedia]);

  const recordRep = useCallback(
    (count: number, source: "mediapipe" | "voice_confirm" | "manual_tap") => {
      if (phaseRef.current !== "running") return;
      repRef.current = count;
      setRep(count);
      setArmFlash(true);
      window.setTimeout(() => setArmFlash(false), 2200);
      void emitV4Event({
        type: "video.rep",
        payload: { sessionId: sessionIdRef.current, rep: count, of: TARGET_REPS },
        demo: modeLabel === "demo",
      });
      void fetch("/api/v4/reps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sessionIdRef.current, exerciseId: "arm_raises", repIndex: count, source }),
      }).catch(() => undefined);
      if (source !== "voice_confirm") {
        const cue = poseCueRef.current === "off" ? "camera off" : poseCueRef.current;
        coach.sendEvent(
          count >= TARGET_REPS
            ? `[sensor] set complete: rep ${count}/${TARGET_REPS}, cue ${cue}. Praise Papa ji and ask how his knee feels.`
            : `[sensor] rep ${count}/${TARGET_REPS}, cue ${cue}`,
        );
      }
    },
    [coach, modeLabel],
  );

  const onPoseArmRep = useCallback((count: number) => recordRep(count, "mediapipe"), [recordRep]);

  const {
    setVideoNode,
    setCanvasNode,
    reps: poseReps,
    enabled: poseOn,
    denied: poseDenied,
    cue: poseCue,
    start: startPose,
    stop: stopPose,
  } = useArmRaisePose(onPoseArmRep);

  const bindPoseVideo = useCallback(
    (node: HTMLVideoElement | null) => {
      poseVideoRef.current = node;
      setVideoNode(node);
    },
    [setVideoNode],
  );

  useEffect(() => {
    poseCueRef.current = poseCue;
  }, [poseCue]);

  useEffect(() => {
    onVoiceRepRef.current = (n) => {
      if (poseOn) return; // MediaPipe stays the deterministic counter when the camera is on.
      recordRep(Math.min(TARGET_REPS, n ?? repRef.current + 1), "voice_confirm");
    };
  }, [poseOn, recordRep]);

  useEffect(() => {
    setCameraOn(poseOn);
  }, [poseOn]);

  useEffect(() => {
    if (poseReps > prevPoseReps.current && poseOn) {
      setArmFlash(true);
      window.setTimeout(() => setArmFlash(false), 2200);
    }
    prevPoseReps.current = poseReps;
  }, [poseOn, poseReps]);

  useEffect(() => {
    if (phase !== "running") return;
    const id = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    coach.setVolume(volume);
    const audio = coachAudioRef.current;
    if (audio) audio.volume = volume;
  }, [coach, volume]);

  useEffect(() => {
    coach.setMicMuted(!micOn);
  }, [coach, micOn]);

  useEffect(() => {
    const idle = companionIdleRef.current;
    const speaking = companionSpeakRef.current;
    if (!idle || !speaking) return;
    if (companionSpeaking) {
      idle.pause();
      void speaking.play().catch(() => undefined);
    } else {
      speaking.pause();
      if (!mediaPaused) void idle.play().catch(() => undefined);
    }
  }, [companionSpeaking, mediaPaused]);

  const startSession = () => {
    // Synchronous part of the tap: unlock audio + mic + camera before any await (autoplay policy).
    haltMedia();
    setConnectError(null);
    setStop9Ms(null);
    setPainLevel(null);
    setRep(0);
    repRef.current = 0;
    painsRef.current = [];
    stopsRef.current = 0;
    startedAtRef.current = Date.now();
    setElapsed(0);
    setMediaPaused(false);
    setPhase("running");
    stopArmRef.current = null;
    if (!poseOn && !poseDenied) void startPose().catch(() => undefined);
    coach.start();
    const idle = companionIdleRef.current;
    if (idle) void idle.play().catch(() => undefined);

    void (async () => {
      let res: VideoSessionResponse;
      try {
        const r = await fetch(API.videoSession, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lang, elderId: CAST.elder.id }),
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!r.ok) throw new Error(`session_${r.status}`);
        res = (await r.json()) as VideoSessionResponse;
      } catch {
        res = { mode: "demo", sessionId: crypto.randomUUID(), reason: "provider_error" };
      }
      setSession(res);
      setModeLabel(res.mode === "live" ? "live" : "demo");
    })();
  };

  const onPainSelect = useCallback(
    (level: PainLevel, where?: string) => {
      const score = level === "kam" ? 1 : level === "thoda" ? 3 : 5;
      setPainLevel(level);
      painsRef.current.push({ level, where });
      const halted = score >= PAIN_HALT_THRESHOLD;
      void emitV4Event({
        type: "pain.reported",
        payload: { score, halted, sessionId: sessionIdRef.current },
        demo: modeLabel === "demo",
      });
      if (halted) {
        void emitV4Event({
          type: "alert.raised",
          payload: {
            reason: "pain_high",
            score,
            elderId: CAST.elder.id,
            notify: [CAST.son.id, CAST.physio.id],
          },
          demo: modeLabel === "demo",
        });
        stopArmRef.current = performance.now();
        postFamily("alert", "pain_bahut");
        safety.interrupt("pain_bahut");
        return;
      }
      coach.sendEvent(`[pain] Papa ji reported ${level} pain${where ? ` in the ${where}` : ""}. Respond with care; slow down or rest.`);
      if (phaseRef.current === "pain") {
        coach.end();
        haltMedia();
        setPhase("done");
      }
    },
    [coach, haltMedia, modeLabel, postFamily, safety],
  );

  const endSession = useCallback(() => {
    if (startedAtRef.current !== null) postFamily("summary");
    startedAtRef.current = null;
    coach.end();
    haltMedia();
    stopPose();
    setPhase("done");
    void emitV4Event({
      type: "video.ended",
      payload: { sessionId: sessionIdRef.current, reason: "complete" },
      demo: modeLabel === "demo",
    });
  }, [coach, haltMedia, modeLabel, postFamily, stopPose]);

  useEffect(() => {
    onPainRef.current = (level, where) => onPainSelect(level, where);
    onEndRef.current = () => endSession();
  }, [endSession, onPainSelect]);

  const repeat = () => {
    if (phase !== "running") return;
    coach.sendEvent("[repeat] Papa ji asked you to repeat the last instruction, slowly.");
  };

  const resume = () => {
    clearTimers();
    setMediaPaused(false);
    setPhase("running");
    coach.resume();
    const idle = companionIdleRef.current;
    if (idle) void idle.play().catch(() => undefined);
  };

  const toggleCamera = () => {
    if (poseOn) {
      stopPose();
      setCameraOn(false);
    } else {
      void startPose().then(() => setCameraOn(true));
    }
  };

  const target = TARGET_REPS;
  const shownRep = poseOn ? poseReps : rep;
  const ring = Math.min(1, shownRep / target);
  const radius = 46;
  const circ = 2 * Math.PI * radius;

  const safetyHold = phase === "calm" || phase === "pain";
  const saharaLine =
    safetyHold || painLevel === "bahut"
      ? "Theek hai Papa ji, hum ruk gaye hain. Aaram se saans lijiye."
      : phase === "done"
        ? "Shabaash Papa ji! Aaj ka routine poora hua."
        : phase === "idle"
          ? "Namaste Papa ji! Tap start and talk to me in your language."
          : coach.status === "connecting"
            ? "Sahara is joining…"
            : coach.caption || "Listening — speak in any language.";
  const papaLine = phase === "running" ? coach.heard : "";

  const stepHudKey = `${phase}-${coach.status}-${saharaLine.slice(0, 24)}`;
  const liveLabel = sessionLive
    ? coach.status === "live" || coach.status === "fallback"
      ? coachModeLabel(coach.mode)
      : "Connecting"
    : phase === "connecting"
      ? "Connecting"
      : "Ready";

  return (
    <VideoHudMotionConfig>
      <PageTransition>
        <div className={styles.callRoot}>
          <header className={styles.topBar}>
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <SaharaBrandMark tone="dark" href="/" />
              <span className="hidden h-6 w-px bg-stage-line sm:block" aria-hidden />
              <div className="hidden min-w-0 items-center gap-2 sm:flex">
                <span className={`${styles.liveDot} ${styles.livePulse}`}>
                  <span className={styles.liveDotCore} />
                </span>
                <span className="font-mono text-sm text-stage-text tabular-nums md:text-[15px]">
                  {liveLabel} · {clock(elapsed)}
                </span>
              </div>
            </div>
            <label className="hidden min-h-11 items-center gap-2 rounded-[14px] border border-stage-line bg-stage-surface px-3 sm:flex">
              <span className="sr-only">Speaker volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                aria-label="Speaker volume"
                className="w-20 accent-terracotta"
                onChange={(e) => setVolume(Number(e.target.value))}
              />
            </label>
            <div className="flex shrink-0 items-center gap-2">
              <MobileTimerPill elapsed={elapsed} liveLabel={liveLabel} className="sm:hidden" />
              <HearingPill
                className="hidden sm:block"
                detected={coach.detectedLanguage}
                previous={coach.previousLanguage}
                switches={coach.languageSwitches}
                choice={coach.languageChoice}
              />
              <ConnectionPill className="hidden md:flex" />
              <Link href="/family" className={styles.backLink} aria-label="Back to family overview">
                <ArrowLeft className="size-4 shrink-0" aria-hidden />
                <span className="hidden lg:inline">Family</span>
              </Link>
            </div>
          </header>

          <h1 className="sr-only">AI Video Companion for Papa ji</h1>

          <div className={styles.langStrip}>
            <HearingPill
              className="sm:hidden"
              detected={coach.detectedLanguage}
              previous={coach.previousLanguage}
              switches={coach.languageSwitches}
              choice={coach.languageChoice}
            />
            <LanguageBar value={coach.languageChoice} onChange={coach.setLanguageChoice} className="w-full sm:w-auto sm:flex-1" />
          </div>

          <div className={styles.callScroll}>
            <div className={styles.mainGrid}>
              <section className={styles.stageColumn} aria-label="Video companion stage">
                <div
                  className={`${styles.companionTile} ${companionSpeaking && !mediaPaused ? `${styles.companionGlow} ${styles.companionGlowSpeaking}` : ""}`}
                >
                  <video
                    ref={companionIdleRef}
                    className={`absolute inset-0 h-full w-full object-cover object-[center_22%] ${companionSpeaking ? "opacity-0" : "opacity-100"}`}
                    poster={V4_MEDIA.companionIdle.poster}
                    src={V4_MEDIA.companionIdle.src}
                    muted
                    loop
                    playsInline
                    autoPlay={!mediaPaused && !companionSpeaking}
                    aria-hidden={companionSpeaking}
                  />
                  <video
                    ref={companionSpeakRef}
                    className={`absolute inset-0 h-full w-full object-cover object-[center_22%] ${companionSpeaking ? "opacity-100" : "opacity-0"}`}
                    poster={V4_MEDIA.companionSpeaking.poster}
                    src={V4_MEDIA.companionSpeaking.src}
                    muted
                    loop
                    playsInline
                    aria-hidden={!companionSpeaking}
                    aria-label="Sahara, the exercise companion"
                  />
                  <div className={styles.vignetteTop} aria-hidden />
                  <div className={styles.vignetteSide} aria-hidden />

                  <div className={`absolute left-4 top-4 z-10 md:left-5 md:top-5 ${styles.chip}`}>
                    <span className={`${styles.liveDot} ${styles.livePulse}`}>
                      <span className={styles.liveDotCore} />
                    </span>
                    <span className="font-medium">Sahara</span>
                    <span className="font-devanagari text-[13px] text-stage-text-2" lang="hi">
                      सहारा
                    </span>
                  </div>

                  <div className={styles.wavePill} aria-hidden={!companionSpeaking}>
                    <VoiceWaveform
                      active={companionSpeaking && !mediaPaused}
                      label={companionSpeaking ? "Sahara speaking" : "Listening"}
                      className="!h-10"
                    />
                  </div>

                  <div className={styles.pipFrame} aria-label="Papa ji self view with pose tracking">
                    <div className="absolute inset-0" style={{ transform: "scaleX(-1)" }}>
                      <video ref={bindPoseVideo} className="h-full w-full object-cover object-[center_20%]" playsInline muted />
                      <canvas ref={setCanvasNode} className="pointer-events-none absolute inset-0 h-full w-full" />
                    </div>
                    {armFlash && poseOn ? (
                      <div className={`${styles.armFlash} ${styles.armFlashShow}`}>
                        <Check className="size-3.5" aria-hidden />
                        <span>Arm raised</span>
                      </div>
                    ) : null}
                    {poseDenied ? (
                      <div className={styles.pipDenied}>
                        <p className="font-medium text-stage-text">Audio-guided mode</p>
                        <p className="text-caption text-stage-text-2" lang="hi">
                          {CAMERA_PRIVACY_LABEL.hi}
                        </p>
                        <PressSpring
                          type="button"
                          className={styles.manualRepBtn}
                          onClick={() => recordRep(Math.min(TARGET_REPS, rep + 1), "manual_tap")}
                        >
                          Ho gaya · <span lang="hi">हो गया</span>
                        </PressSpring>
                      </div>
                    ) : null}
                    {!poseOn && !poseDenied && phase === "running" ? (
                      <div className={styles.pipDenied}>
                        <p className="text-stage-text-2">{CAMERA_PRIVACY_LABEL.en}</p>
                      </div>
                    ) : null}
                    <div className={styles.pipLabel}>
                      <span className="inline-block rounded-full bg-stage-bg/70 px-2 py-0.5 text-[11px] font-medium text-stage-text-2">
                        Papa ji
                      </span>
                    </div>
                  </div>

                  <div
                    className={styles.captionBar}
                    style={{ opacity: ccOn ? 1 : 0.35 }}
                    aria-hidden={!ccOn}
                  >
                    <HudCrossfade hudKey={stepHudKey} className={styles.captionCard}>
                      <div className="flex items-start gap-3">
                        <CaptionIcon />
                        <div className="min-w-0 flex-1">
                          <LiveCaptions sahara={saharaLine} papa={papaLine} hint={coach.detectedLanguage} />
                        </div>
                      </div>
                    </HudCrossfade>
                  </div>

                  {(phase === "idle" || phase === "connecting") && (
                    <div className={styles.idleOverlay}>
                      <p className="text-[15px] font-medium text-stage-text-2">
                        Papa ji · Week 3 Knee &amp; Mobility · Dr. Neha Mehta
                      </p>
                      {connectError ? <p className="text-caption text-dhoop" role="status">{connectError}</p> : null}
                      <PressSpring
                        type="button"
                        data-testid="video-start"
                        className={styles.beginBtn}
                        disabled={phase === "connecting"}
                        onClick={() => void startSession()}
                      >
                        <span className="flex items-center gap-3">
                          <Mic className="size-7 shrink-0" aria-hidden />
                          <span className="text-left">
                            <span className="block text-[22px] leading-tight md:text-[26px]">
                              {phase === "connecting" ? "Connecting…" : "Start today\u2019s session"}
                            </span>
                            <span className="block text-[15px] font-medium opacity-90">Tap and speak — any language</span>
                          </span>
                        </span>
                      </PressSpring>
                      <p className="max-w-xs text-center text-[14px] text-stage-text-2">
                        Say &ldquo;Ruko&rdquo; or press <span className="font-mono font-semibold text-stage-text">9</span> to stop anytime.
                      </p>
                    </div>
                  )}

                  {safetyHold ? (
                    <SafetyCalmCard reason={painLevel === "bahut" ? "pain" : "stop"} stoppedAt={stoppedAt} onResume={resume}>
                      {phase === "pain" ? (
                        <PainButtons painLevel={painLevel} onSelect={onPainSelect} question="How is the knee feeling now?" />
                      ) : null}
                    </SafetyCalmCard>
                  ) : null}
                </div>
              </section>

              <aside className={styles.sideColumn} aria-label="Session progress">
                <div className={styles.panelTile}>
                  <div className="flex items-center gap-5">
                    <div className={styles.repRingWrap} aria-hidden>
                      <svg className="h-full w-full -rotate-90" viewBox="0 0 112 112">
                        <circle cx="56" cy="56" r={radius} fill="none" stroke="#3A332A" strokeWidth="8" />
                        <circle
                          cx="56"
                          cy="56"
                          r={radius}
                          fill="none"
                          stroke="#2E8A5E"
                          strokeWidth="8"
                          strokeDasharray={circ}
                          strokeDashoffset={circ * (1 - ring)}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className={`${styles.repCount} text-stage-text`}>{shownRep}</span>
                        <span className="font-mono text-[13px] text-stage-text-2">/ {target}</span>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium uppercase tracking-wide text-stage-text-2">Arm raises · reps</p>
                      <p className="font-display text-[26px] font-semibold leading-none tracking-tight text-stage-text md:text-[28px]">
                        {shownRep}{" "}
                        <span className="font-sans text-[18px] font-normal text-stage-text-2">of</span> {target}
                      </p>
                      <p className="mt-2 text-[15px] font-semibold text-neem" data-testid="rep-source">
                        {shownRep >= target ? "Set complete!" : poseOn ? "Counted by camera" : "Counted by voice"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className={styles.panelTile}>
                  <NowTile poseCue={poseCue} poseOn={poseOn} modeNote={coachModeLabel(coach.mode)} />
                </div>

                <div className={styles.panelTile}>
                  <p className="mb-3 text-[13px] font-medium uppercase tracking-wide text-stage-text-2">Next up</p>
                  <ul className="space-y-2.5">
                    {NEXT_MOVES.map((item) => (
                      <li key={item.title} className="flex items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-stage-line bg-stage-bg text-stage-text-2">
                          <item.icon className="size-[18px]" aria-hidden />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[17px] font-medium leading-tight text-stage-text">{item.title}</p>
                          <p className="text-[13px] text-stage-text-2">{item.detail}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={styles.panelTile}>
                  <p className="mb-1 text-[17px] font-medium text-stage-text md:text-[18px]">How is the knee feeling?</p>
                  <p className="mb-3 font-devanagari text-[14px] text-stage-text-2" lang="hi">
                    घुटने कैसे लग रहे हैं?
                  </p>
                  <PainButtons painLevel={painLevel} onSelect={onPainSelect} />
                </div>
              </aside>
            </div>
          </div>

          <footer className={styles.dock}>
            <div className={styles.dockInner}>
              <ControlDockRow
                micOn={micOn}
                cameraOn={cameraOn}
                ccOn={ccOn}
                stop9Ms={stop9Ms}
                stopped={safetyHold}
                sessionActive={sessionLive || phase === "done"}
                onMic={() => setMicOn((v) => !v)}
                onCamera={toggleCamera}
                onCc={() => setCcOn((v) => !v)}
                onRepeat={repeat}
                onStopPointerDown={() => {
                  stopArmRef.current = performance.now();
                }}
                onStop={() => safety.interrupt("ui_stop_9")}
                onEnd={endSession}
              />
              <p className={styles.footnote}>
                Rep counting runs on this device. {CAMERA_PRIVACY_LABEL.en} Exercise companion, not a doctor · डॉक्टर
                नहीं।
              </p>
            </div>
            <audio ref={coachAudioRef} preload="auto" className="sr-only" />
          </footer>
        </div>
      </PageTransition>
    </VideoHudMotionConfig>
  );
}

function MobileTimerPill({
  elapsed,
  liveLabel,
  className = "",
}: {
  elapsed: number;
  liveLabel: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-1.5 rounded-full border border-stage-line bg-stage-surface px-2.5 py-1.5 ${className}`}>
      <span className={`${styles.liveDot} ${styles.livePulse}`}>
        <span className={styles.liveDotCore} />
      </span>
      <span className="font-mono text-[13px] text-stage-text tabular-nums">
        {liveLabel === "Live" ? clock(elapsed) : liveLabel}
      </span>
    </div>
  );
}

function ConnectionPill({ className = "" }: { className?: string }) {
  return (
    <div
      className={`items-center gap-1.5 rounded-full border border-stage-line bg-stage-surface px-3 py-2 text-[14px] text-stage-text-2 ${className}`}
      title="Connection quality"
    >
      <Signal className="size-[18px] text-neem" aria-hidden />
      <span>Excellent</span>
    </div>
  );
}

function CaptionIcon() {
  return (
    <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border border-terracotta/40 bg-terracotta/20">
      <MessageCircle className="size-[18px] text-terracotta" aria-hidden />
    </span>
  );
}

const CUE_TEXT: Record<PostureCue | "off", { text: string; tone: string }> = {
  ok: { text: "Good posture — keep going", tone: "text-neem" },
  sit_taller: { text: "Sit a little taller, Papa ji", tone: "text-dhoop" },
  move_slower: { text: "Slower, gently — no rush", tone: "text-dhoop" },
  unavailable: { text: "Camera can’t see you — Sahara counts by voice", tone: "text-stage-text-2" },
  off: { text: "Camera off — say “ho gaya” after each rep", tone: "text-stage-text-2" },
};

function NowTile({ poseCue, poseOn, modeNote }: { poseCue: PostureCue | "off"; poseOn: boolean; modeNote: string }) {
  const cue = CUE_TEXT[poseOn ? poseCue : "off"];
  return (
    <>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="mb-1 text-[13px] font-medium uppercase tracking-wide text-dhoop">Now</p>
          <h2 className="font-display text-[22px] font-semibold leading-tight tracking-tight text-stage-text md:text-[24px]">
            Seated arm raise
          </h2>
          <p className="mt-1 text-[16px] text-stage-text-2">Week 3 Knee &amp; Mobility · Dr. Neha Mehta</p>
        </div>
        <div
          className="flex size-14 shrink-0 items-end justify-center gap-1.5 rounded-[14px] border border-stage-line bg-stage-bg pb-2.5"
          aria-hidden
        >
          <span className={`h-7 w-2 rounded-full bg-terracotta ${styles.armL}`} />
          <span className="mb-0.5 size-3.5 rounded-full bg-stage-text-2/80" />
          <span className={`h-7 w-2 rounded-full bg-terracotta ${styles.armR}`} />
        </div>
      </div>
      <p
        className={`rounded-[12px] border border-stage-line bg-stage-bg px-3 py-2.5 text-[17px] font-semibold ${cue.tone}`}
        data-testid="posture-cue"
        aria-live="polite"
      >
        {cue.text}
      </p>
      <ul className="mt-3 space-y-1.5 text-[14px] text-stage-text-2">
        <li className="flex items-center gap-2">
          <Cpu className="size-[18px] shrink-0 text-neem" aria-hidden />
          <span>{poseOn ? "Camera counts each rep on this phone" : "Reps counted when Papa ji says so"}</span>
        </li>
        <li className="flex items-center gap-2" data-testid="video-coach-mode">
          <Sparkles className="size-[18px] shrink-0 text-terracotta" aria-hidden />
          <span>{modeNote} coaches form · any language</span>
        </li>
      </ul>
    </>
  );
}

function PainButtons({
  painLevel,
  onSelect,
  question,
}: {
  painLevel: PainLevel | null;
  onSelect: (level: PainLevel) => void;
  question?: string;
}) {
  return (
    <div>
      {question ? <p className="mb-2 text-[17px] font-semibold text-stage-text">{question}</p> : null}
      <div className={styles.painGrid} role="group" aria-label="Pain level">
        {(
          [
            ["kam", "A little", "कम"],
            ["thoda", "Some", "थोड़ा"],
            ["bahut", "A lot", "बहुत"],
          ] as const
        ).map(([id, label, hi]) => (
          <PressSpring
            key={id}
            type="button"
            data-testid={`pain-${id}`}
            className={painClass(id, painLevel === id)}
            aria-pressed={painLevel === id}
            onClick={() => onSelect(id)}
          >
            {label}
            <span className="mt-0.5 block font-devanagari text-[13px] font-normal opacity-90" lang="hi">
              {hi}
            </span>
          </PressSpring>
        ))}
      </div>
    </div>
  );
}

function ControlDockRow({
  micOn,
  cameraOn,
  ccOn,
  stop9Ms,
  stopped,
  sessionActive,
  onMic,
  onCamera,
  onCc,
  onRepeat,
  onStopPointerDown,
  onStop,
  onEnd,
}: {
  micOn: boolean;
  cameraOn: boolean;
  ccOn: boolean;
  stop9Ms: number | null;
  stopped: boolean;
  sessionActive: boolean;
  onMic: () => void;
  onCamera: () => void;
  onCc: () => void;
  onRepeat: () => void;
  onStopPointerDown: () => void;
  onStop: () => void;
  onEnd: () => void;
}) {
  return (
    <div className={styles.dockRow}>
      <div className="order-2 flex flex-wrap items-center justify-center gap-2 sm:order-1 sm:justify-start">
        <PressSpring
          type="button"
          className={`${styles.ctlBtn} ${!micOn ? styles.ctlBtnMuted : ""}`}
          aria-pressed={micOn}
          aria-label={micOn ? "Microphone on" : "Microphone off"}
          onClick={onMic}
        >
          {micOn ? <Mic className="size-6" aria-hidden /> : <MicOff className="size-6" aria-hidden />}
          <span className="text-stage-text-2">Mic</span>
        </PressSpring>
        <PressSpring
          type="button"
          className={`${styles.ctlBtn} ${!cameraOn ? styles.ctlBtnMuted : ""}`}
          aria-pressed={cameraOn}
          aria-label={cameraOn ? "Camera on" : "Camera off"}
          onClick={onCamera}
        >
          {cameraOn ? <Video className="size-6" aria-hidden /> : <VideoOff className="size-6" aria-hidden />}
          <span className="text-stage-text-2">Camera</span>
        </PressSpring>
        <PressSpring
          type="button"
          className={`${styles.ctlBtn} ${ccOn ? styles.ctlBtnCcOn : styles.ctlBtnMuted}`}
          aria-pressed={ccOn}
          aria-label={ccOn ? "Captions on" : "Captions off"}
          onClick={onCc}
        >
          <ClosedCaption className={`size-6 ${ccOn ? "text-neem" : ""}`} aria-hidden />
          <span className={ccOn ? "text-neem" : "text-stage-text-2"}>CC</span>
        </PressSpring>
        <PressSpring type="button" className={`${styles.ctlBtn} hidden sm:inline-flex`} onClick={onRepeat}>
          <RotateCcw className="size-5" aria-hidden />
          <span className="text-stage-text-2">Repeat</span>
        </PressSpring>
      </div>

      <div className={`${styles.stopWrap} order-1 sm:order-2`}>
        <div className="relative">
          <span className={`${styles.stopRing} absolute inset-0`} aria-hidden />
          <span className={`${styles.stopRing} ${styles.stopRingDelay} absolute inset-0`} aria-hidden />
          <PressSpring
            type="button"
            data-testid="video-stop9"
            className={`${styles.stopBtn} ${stopped ? styles.stopBtnFired : ""}`}
            onPointerDown={onStopPointerDown}
            onClick={onStop}
            aria-label="Stop or pain: stop the exercise now. Press 9 or say Ruko or Stop"
          >
            <span className="flex items-center gap-2">
              {stopped ? <Check className="size-7 md:size-8" aria-hidden /> : <Hand className="size-7 md:size-8" aria-hidden />}
              <span className="font-display text-[24px] font-semibold leading-none tracking-tight md:text-[28px]">
                {stopped ? "STOPPED" : "STOP / PAIN · 9"}
              </span>
            </span>
            <span className="text-[13px] font-medium text-white/90 md:text-[14px]">
              {stopped ? "Resting · Rohit alerted" : <>Press 9 or say &ldquo;Ruko&rdquo; / &ldquo;Stop&rdquo;</>}
            </span>
          </PressSpring>
        </div>
        <p
          data-stop9-ms={stop9Ms ?? undefined}
          data-testid="video-stop9-ms"
          className="mt-1.5 font-mono text-[12px] text-stage-text-2 tabular-nums md:text-[13px]"
        >
          {stop9Ms !== null ? `Stopped in ${stop9Ms} ms` : "Stops in under 300 ms"}
        </p>
      </div>

      <div className="order-3 hidden min-w-[200px] items-center justify-end sm:flex">
        {sessionActive ? (
          <PressSpring type="button" className={`${styles.ctlBtn} !min-h-16 !flex-row !gap-2 !px-4`} onClick={onEnd}>
            <PhoneOff className="size-5" aria-hidden />
            <span className="text-[15px] font-medium text-stage-text-2">End</span>
          </PressSpring>
        ) : null}
      </div>
    </div>
  );
}