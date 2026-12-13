"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ClosedCaption,
  Cpu,
  Footprints,
  Hand,
  Lock,
  MessageCircle,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Sparkles,
  Video,
  VideoOff,
  Volume2,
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
import { HudCrossfade, HudRepPulse, VideoHudMotionConfig } from "@/v4/video/hud-motion";
import {
  STOP_CLIP_PROMPT_ID,
  buildStop9Payload,
  measureStop9Latency,
  stopMediaSinks,
  withinStopBudget,
} from "@/v4/video/stop9";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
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
  { title: "Seated knee lift", detail: "8 reps · both sides" },
  { title: "Ankle circles", detail: "10 each way" },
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
  const radius = 23;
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
  const coachConnected = coach.status === "live" || coach.status === "fallback";
  const liveLabel = sessionLive
    ? coachConnected
      ? coachModeLabel(coach.mode)
      : "Connecting"
    : phase === "connecting"
      ? "Connecting"
      : "Ready";
  const connected = sessionLive && coachConnected;
  const statusText = connected
    ? `Connected · Voice${poseOn ? " + Camera" : ""}`
    : sessionLive || phase === "connecting"
      ? "Connecting…"
      : phase === "done"
        ? "Session ended"
        : "Ready";
  const voiceText = safetyHold
    ? "Paused · resting"
    : companionSpeaking
      ? "Sahara is speaking…"
      : !micOn
        ? "Mic is off · tap Mic to talk"
        : coach.status === "connecting"
          ? "Sahara is joining…"
          : "Sahara is listening…";
  // Camera fills the warm frame when it's on; otherwise Sahara fills it and the self-view sits in the corner.
  const cameraMain = poseOn;
  const showVoicePill = phase === "running" || safetyHold;

  const controls = (
    <ControlButtons
      micOn={micOn}
      cameraOn={cameraOn}
      ccOn={ccOn}
      onMic={() => setMicOn((v) => !v)}
      onCamera={toggleCamera}
      onCc={() => setCcOn((v) => !v)}
      onRepeat={repeat}
    />
  );

  return (
    <VideoHudMotionConfig>
      <PageTransition>
        <div className={styles.callRoot}>
          <header className={styles.topBar}>
            <div className={styles.topInner}>
              <div className={styles.topLeft}>
                <SaharaBrandMark tone="light" href="/" />
              </div>
              <div className={styles.topCenter}>
                <span className={styles.exercisePill} title={`${EXERCISE_PLAN} · ${CAST.physio.name.en}`}>
                  Week 3 · {EXERCISE_NAME}
                </span>
                <span
                  className={`${styles.statusPill} ${connected ? styles.statusPillOn : ""}`}
                  role="status"
                  data-testid="video-connection"
                  title={liveLabel}
                >
                  <span className={styles.statusDot} aria-hidden />
                  {connected ? (
                    <>
                      Connected<span className={styles.statusLong}> · Voice{poseOn ? " + Camera" : ""}</span>
                    </>
                  ) : (
                    statusText
                  )}
                </span>
                <span className={styles.timer} aria-label={`${liveLabel}, elapsed ${clock(elapsed)}`}>
                  {sessionLive ? `${liveLabel} · ` : ""}
                  {clock(elapsed)}
                </span>
              </div>
              <div className={styles.topRight}>
                <label className={styles.volume}>
                  <Volume2 className="size-4 shrink-0" aria-hidden />
                  <span className="sr-only">Speaker volume</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={volume}
                    aria-label="Speaker volume"
                    onChange={(e) => setVolume(Number(e.target.value))}
                  />
                </label>
                <Link href="/family" className={styles.backLink} aria-label="Back to family overview">
                  <ArrowLeft className="size-4 shrink-0" aria-hidden />
                  <span className="hidden lg:inline">Family</span>
                </Link>
              </div>
            </div>
          </header>

          <h1 className="sr-only">AI Video Companion for Papa ji</h1>

          <main className={styles.stage}>
            <section
              className={`${styles.viewport} ${companionSpeaking && !mediaPaused ? styles.viewportSpeaking : ""}`}
              aria-label="Video companion stage"
            >
              {/* Sahara companion layer */}
              <div className={`${styles.layer} ${cameraMain ? styles.layerPip : ""}`}>
                <video
                  ref={companionIdleRef}
                  className={`${styles.media} object-[center_22%] ${companionSpeaking ? "opacity-0" : "opacity-100"}`}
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
                  className={`${styles.media} object-[center_22%] ${companionSpeaking ? "opacity-100" : "opacity-0"}`}
                  poster={V4_MEDIA.companionSpeaking.poster}
                  src={V4_MEDIA.companionSpeaking.src}
                  muted
                  loop
                  playsInline
                  aria-hidden={!companionSpeaking}
                  aria-label="Sahara, the exercise companion"
                />
                {cameraMain ? (
                  <div className={styles.pipTag}>
                    <span>Sahara</span>
                  </div>
                ) : null}
              </div>

              {/* Papa ji's live camera layer (MediaPipe pose runs on this video) */}
              <div
                className={`${styles.layer} ${cameraMain ? "" : `${styles.layerPip} ${styles.layerPipCamera}`}`}
                aria-label="Papa ji self view with pose tracking"
              >
                <div className="absolute inset-0" style={{ transform: "scaleX(-1)" }}>
                  <video ref={bindPoseVideo} className={`${styles.media} object-[center_20%]`} playsInline muted />
                  <canvas ref={setCanvasNode} className="pointer-events-none absolute inset-0 h-full w-full" />
                </div>
                {armFlash && poseOn ? (
                  <div className={styles.armFlash}>
                    <Check className="size-3.5" aria-hidden />
                    <span>Rep counted</span>
                  </div>
                ) : null}
                {poseDenied ? (
                  <div className={styles.cameraNote}>
                    <p className={styles.cameraNoteTitle}>Audio-guided mode</p>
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
                  <div className={styles.cameraNote}>
                    <VideoOff className="size-5" aria-hidden />
                    <p>Camera off</p>
                  </div>
                ) : null}
                {!cameraMain ? (
                  <div className={styles.pipTag}>
                    <span>Papa ji</span>
                  </div>
                ) : null}
              </div>

              {phase !== "idle" && phase !== "connecting" && phase !== "done" ? (
                <div className={styles.hudTop}>
                  <div className={styles.repCard}>
                    <svg className={styles.repRing} viewBox="0 0 56 56" aria-hidden>
                      <circle cx="28" cy="28" r={radius} stroke="var(--st-sand, #E6DDD2)" strokeWidth="5" fill="none" />
                      <circle
                        cx="28"
                        cy="28"
                        r={radius}
                        stroke="var(--st-sage, #2E7D5B)"
                        strokeWidth="5"
                        fill="none"
                        strokeDasharray={circ}
                        strokeDashoffset={circ * (1 - ring)}
                        strokeLinecap="round"
                        transform="rotate(-90 28 28)"
                        style={{ transition: "stroke-dashoffset 280ms cubic-bezier(0.2, 0, 0, 1)" }}
                      />
                    </svg>
                    <div className="min-w-0">
                      <span className={styles.repLabel}>Today&apos;s goal · arm raises</span>
                      <HudRepPulse rep={shownRep} className={styles.repNum}>
                        <span aria-label={`Rep ${shownRep} of ${target}`}>
                          Rep {shownRep} / {target}
                        </span>
                      </HudRepPulse>
                      <span className={styles.repSource} data-testid="rep-source">
                        {shownRep >= target ? "Set complete!" : poseOn ? "Counted by camera" : "Counted by voice"}
                      </span>
                    </div>
                  </div>
                  <PostureChip poseCue={poseCue} poseOn={poseOn} />
                </div>
              ) : null}

              {showVoicePill ? (
                <div className={styles.voicePill} role="status" aria-live="polite">
                  <span className={`${styles.micDot} ${!micOn || safetyHold ? styles.micDotMuted : ""}`}>
                    {micOn ? <Mic className="size-5" aria-hidden /> : <MicOff className="size-5" aria-hidden />}
                  </span>
                  <span className={`${styles.wave} ${companionSpeaking ? styles.waveActive : ""}`} aria-hidden>
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className={styles.voiceText}>{voiceText}</span>
                </div>
              ) : null}

              {(phase === "idle" || phase === "connecting") && (
                <div className={styles.overlay}>
                  <div className={styles.overlayCard}>
                    <span className={styles.eyebrow}>
                      Papa ji · Week 3 Knee &amp; Mobility · {CAST.physio.name.en}
                    </span>
                    <h2 className={styles.overlayTitle}>Namaste, Papa ji</h2>
                    <p className={styles.overlaySub}>
                      Today: {EXERCISE_NAME.toLowerCase()}, {TARGET_REPS} gentle reps. Sahara watches, counts and talks with
                      you in your language.
                    </p>
                    {connectError ? (
                      <p className={styles.overlayError} role="status">
                        {connectError}
                      </p>
                    ) : null}
                    <PressSpring
                      type="button"
                      data-testid="video-start"
                      className={styles.beginBtn}
                      disabled={phase === "connecting"}
                      onClick={() => void startSession()}
                    >
                      <Mic className="size-7 shrink-0" aria-hidden />
                      <span>
                        <span className={styles.beginMain}>
                          {phase === "connecting" ? "Connecting…" : "Start today’s session"}
                        </span>
                        <span className={styles.beginSub}>Tap and speak — any language</span>
                      </span>
                    </PressSpring>
                    <p className={styles.beginNote}>
                      Say &ldquo;Ruko&rdquo; or press <span className={styles.key9}>9</span> to stop anytime.
                    </p>
                  </div>
                </div>
              )}

              {phase === "done" ? (
                <div className={styles.overlay} data-testid="video-done">
                  <div className={styles.overlayCard}>
                    <span className={styles.doneIcon}>
                      <Check className="size-8" aria-hidden />
                    </span>
                    <h2 className={styles.overlayTitle}>
                      {shownRep >= target ? "Shabaash, Papa ji!" : "Rest well, Papa ji"}
                    </h2>
                    <p className={styles.overlaySub}>
                      Today&apos;s session is finished. {CAST.son.name.en} gets a short summary on WhatsApp.
                    </p>
                    <div className={styles.doneStats}>
                      <div className={styles.doneStat}>
                        <span className={styles.doneStatNum}>
                          {shownRep} / {target}
                        </span>
                        <span className={styles.doneStatLabel}>Arm raises</span>
                      </div>
                      <div className={styles.doneStat}>
                        <span className={styles.doneStatNum}>{clock(elapsed)}</span>
                        <span className={styles.doneStatLabel}>Time together</span>
                      </div>
                    </div>
                    <div className={styles.doneActions}>
                      <PressSpring
                        type="button"
                        data-testid="video-restart"
                        className={`${styles.doneBtn} ${styles.doneBtnPrimary}`}
                        onClick={() => void startSession()}
                      >
                        <RotateCcw className="size-5" aria-hidden />
                        Start again
                      </PressSpring>
                      <Link href="/family" className={styles.doneBtn}>
                        <MessageCircle className="size-5" aria-hidden />
                        Family updates
                      </Link>
                    </div>
                  </div>
                </div>
              ) : null}
            </section>

            <aside className={styles.panel} aria-label="Language, captions and session progress">
              <HearingPill
                detected={coach.detectedLanguage}
                previous={coach.previousLanguage}
                switches={coach.languageSwitches}
                choice={coach.languageChoice}
              />

              <div className={styles.captionWrap} style={{ opacity: ccOn ? 1 : 0.35 }} aria-hidden={!ccOn}>
                <HudCrossfade hudKey={stepHudKey}>
                  <LiveCaptions sahara={saharaLine} papa={papaLine} hint={coach.detectedLanguage} />
                </HudCrossfade>
              </div>

              <div className={styles.panelSection}>
                <p className={styles.panelLabel}>Tap any language mid-call</p>
                <LanguageBar value={coach.languageChoice} onChange={coach.setLanguageChoice} />
              </div>

              <div className={styles.ctlMobile}>{controls}</div>

              <div className={styles.panelSection}>
                <p className={styles.panelQuestion}>
                  How is the knee feeling?{" "}
                  <span className={styles.panelHindi} lang="hi">
                    घुटने कैसे लग रहे हैं?
                  </span>
                </p>
                <PainButtons painLevel={painLevel} onSelect={onPainSelect} />
              </div>

              <ul className={styles.metaList}>
                <li data-testid="video-coach-mode">
                  <Sparkles className={styles.metaIcon} aria-hidden />
                  <span>{sessionLive ? coachModeLabel(coach.mode) : "Sahara"} coaches form · any language</span>
                </li>
                <li>
                  <Cpu className={styles.metaIcon} aria-hidden />
                  <span>{poseOn ? "Rep counting runs on this device" : "Reps counted when Papa ji says “ho gaya”"}</span>
                </li>
                <li>
                  <Footprints className={styles.metaIcon} aria-hidden />
                  <span>Next: {NEXT_MOVES.map((m) => `${m.title} (${m.detail})`).join(" · ")}</span>
                </li>
              </ul>

              <p className={styles.privacy}>
                <Lock aria-hidden />
                <span>
                  {CAMERA_PRIVACY_LABEL.en}
                  <br />
                  Exercise companion, not a doctor · <span lang="hi">डॉक्टर नहीं।</span>
                </span>
              </p>
            </aside>

            {safetyHold ? (
              <SafetyCalmCard
                reason={painLevel === "bahut" ? "pain" : "stop"}
                stoppedAt={stoppedAt}
                onResume={resume}
                onEnd={endSession}
              >
                {phase === "pain" ? (
                  <PainButtons painLevel={painLevel} onSelect={onPainSelect} question="How is the knee feeling now?" />
                ) : null}
              </SafetyCalmCard>
            ) : null}
          </main>

          <footer className={styles.stopBar}>
            <div className={styles.stopInner}>
              {controls}
              <PressSpring
                type="button"
                data-testid="video-stop9"
                className={`${styles.stopBtn} ${safetyHold ? styles.stopBtnFired : ""}`}
                onPointerDown={() => {
                  stopArmRef.current = performance.now();
                }}
                onClick={() => safety.interrupt("ui_stop_9")}
                aria-label="Stop / Pain (9): stop the exercise now. Press 9 or say Ruko, Dard or Stop"
              >
                {safetyHold ? <Check className="size-7 shrink-0" aria-hidden /> : <Hand className="size-7 shrink-0" aria-hidden />}
                <span className={styles.stopLabel}>{safetyHold ? "Stopped" : "Stop / Pain (9)"}</span>
                <span className={styles.stopSub}>{safetyHold ? "· Resting · Rohit alerted" : null}</span>
              </PressSpring>
              <div className={styles.stopHelp}>
                <p className={styles.stopHelpText}>Tap, press 9, or say &lsquo;ruko&rsquo; / &lsquo;dard&rsquo; / &lsquo;stop&rsquo; anytime.</p>
                <p data-stop9-ms={stop9Ms ?? undefined} data-testid="video-stop9-ms" className={styles.stopMs}>
                  {stop9Ms !== null ? `Stopped in ${stop9Ms} ms` : "Stops in under 300 ms"}
                </p>
              </div>
              {sessionLive || phase === "done" ? (
                <PressSpring
                  type="button"
                  className={styles.endBtn}
                  onClick={endSession}
                  aria-label="End session"
                  disabled={phase === "done"}
                >
                  <PhoneOff className="size-5" aria-hidden />
                  <span className={styles.endLabel}>End</span>
                </PressSpring>
              ) : null}
            </div>
            <audio ref={coachAudioRef} preload="auto" className="sr-only" />
          </footer>
        </div>
      </PageTransition>
    </VideoHudMotionConfig>
  );
}

const EXERCISE_NAME = "Seated arm raise";
const EXERCISE_PLAN = "Week 3 Knee & Mobility";

const CUE_TEXT: Record<PostureCue | "off", { text: string; tone: "ok" | "warn" | "neutral" }> = {
  ok: { text: "Good posture — keep going", tone: "ok" },
  sit_taller: { text: "Sit a little taller, Papa ji", tone: "warn" },
  move_slower: { text: "Slower, gently — no rush", tone: "warn" },
  unavailable: { text: "Camera can’t see you — Sahara counts by voice", tone: "neutral" },
  off: { text: "Camera off — say “ho gaya” after each rep", tone: "neutral" },
};

function PostureChip({ poseCue, poseOn }: { poseCue: PostureCue | "off"; poseOn: boolean }) {
  const cue = CUE_TEXT[poseOn ? poseCue : "off"];
  const tone = cue.tone === "ok" ? styles.cueOk : cue.tone === "warn" ? styles.cueWarn : styles.cueNeutral;
  const Icon = cue.tone === "ok" ? CheckCircle2 : cue.tone === "warn" ? AlertCircle : VideoOff;
  return (
    <p className={`${styles.cueChip} ${tone}`} data-testid="posture-cue" aria-live="polite">
      <Icon className="size-[18px] shrink-0" aria-hidden />
      <span>{cue.text}</span>
    </p>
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
      {question ? <p className={styles.panelQuestion} style={{ marginBottom: 8 }}>{question}</p> : null}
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
            <span className={styles.painHi} lang="hi">
              {hi}
            </span>
          </PressSpring>
        ))}
      </div>
    </div>
  );
}

function ControlButtons({
  micOn,
  cameraOn,
  ccOn,
  onMic,
  onCamera,
  onCc,
  onRepeat,
}: {
  micOn: boolean;
  cameraOn: boolean;
  ccOn: boolean;
  onMic: () => void;
  onCamera: () => void;
  onCc: () => void;
  onRepeat: () => void;
}) {
  return (
    <div className={styles.ctlGroup}>
      <PressSpring
        type="button"
        className={`${styles.ctlBtn} ${!micOn ? styles.ctlBtnOff : ""}`}
        aria-pressed={micOn}
        aria-label={micOn ? "Microphone on" : "Microphone off"}
        onClick={onMic}
      >
        {micOn ? <Mic className="size-6" aria-hidden /> : <MicOff className="size-6" aria-hidden />}
        <span>Mic</span>
      </PressSpring>
      <PressSpring
        type="button"
        className={`${styles.ctlBtn} ${!cameraOn ? styles.ctlBtnOff : ""}`}
        aria-pressed={cameraOn}
        aria-label={cameraOn ? "Camera on" : "Camera off"}
        onClick={onCamera}
      >
        {cameraOn ? <Video className="size-6" aria-hidden /> : <VideoOff className="size-6" aria-hidden />}
        <span>Camera</span>
      </PressSpring>
      <PressSpring
        type="button"
        className={`${styles.ctlBtn} ${ccOn ? styles.ctlBtnCcOn : styles.ctlBtnOff}`}
        aria-pressed={ccOn}
        aria-label={ccOn ? "Captions on" : "Captions off"}
        onClick={onCc}
      >
        <ClosedCaption className="size-6" aria-hidden />
        <span>CC</span>
      </PressSpring>
      <PressSpring type="button" className={`${styles.ctlBtn} ${styles.ctlRepeat}`} onClick={onRepeat}>
        <RotateCcw className="size-5" aria-hidden />
        <span>Repeat</span>
      </PressSpring>
    </div>
  );
}
