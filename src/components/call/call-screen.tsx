"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Grid3x3,
  Loader2,
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  Send,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Transcript } from "@/components/transcript";
import {
  createEngine,
  expectKind,
  SILENCE_TIMEOUT_MS,
  step,
  type EngineEvent,
  type EngineState,
  type SpokenLine,
} from "@/lib/conversation/engine";
import { DEMO_SCENARIOS, scenarioById, type DemoScenarioId } from "@/lib/conversation/demo-scenarios";
import { inferStepMeta, type IvrStage } from "@/lib/conversation/engine-meta";
import { CONDITION_LABELS } from "@/lib/conversation/exercises";
import { formatClock, LANGUAGE_LABELS } from "@/lib/conversation/language";
import { useAppState } from "@/lib/client/use-app-state";
import { playRingtone, SaharaVoice, speechRecognitionSupported } from "@/lib/client/voice";
import { cn } from "@/lib/utils";
import { formatPhone } from "@/lib/validation";
import type { Alert, InputVia, SessionRecord, TranscriptLine, WhatsAppMessage } from "@/lib/types";
import { CallResult, ExerciseCard, Keypad, ListeningBars, QUICK_REPLIES, SilenceCountdown } from "./call-parts";
import { ProviderEventLogPanel } from "@/components/provider-event-log";
import { TelecomStatusBar } from "./telecom-status-bar";

type Phase = "idle" | "ringing" | "active" | "saving" | "ended";

interface SaveResult {
  session: SessionRecord;
  alerts: Alert[];
  messages: WhatsAppMessage[];
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Wall clock for event handlers (kept out of render code). */
const nowMs = () => Date.now();

function useCallClock(startedAt: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [startedAt]);
  if (!startedAt) return "00:00";
  const s = Math.max(0, Math.floor((now - startedAt) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function CallScreen() {
  const { data, error, loading, refresh } = useAppState();
  const elder = data?.elder;

  const [phase, setPhase] = useState<Phase>("idle");
  const [engine, setEngine] = useState<EngineState | null>(null);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [caption, setCaption] = useState<SpokenLine | null>(null);
  const [exercise, setExercise] = useState<SpokenLine["exercise"] | null>(null);
  const [count, setCount] = useState<SpokenLine["count"] | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [interim, setInterim] = useState("");
  const [silenceDeadline, setSilenceDeadline] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [showKeypad, setShowKeypad] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [callInfo, setCallInfo] = useState<string | null>(null);
  const [result, setResult] = useState<SaveResult | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [ivrStage, setIvrStage] = useState<IvrStage>("ringing");
  const [waDispatch, setWaDispatch] = useState(false);
  const [demoId, setDemoId] = useState<DemoScenarioId | null>(null);
  const [demoPaused, setDemoPaused] = useState(false);
  const [demoSpeed, setDemoSpeed] = useState(1);

  const [sttSupported, setSttSupported] = useState(false);
  const [voiceInput, setVoiceInput] = useState(false);
  const [muted, setMuted] = useState(false);
  const [quick, setQuick] = useState(true);
  const [voiceName, setVoiceName] = useState("");

  const voiceRef = useRef<SaharaVoice | null>(null);
  const engineRef = useRef<EngineState | null>(null);
  const transcriptRef = useRef<TranscriptLine[]>([]);
  const mergeCountRef = useRef(false);
  const runIdRef = useRef(0);
  const phaseRef = useRef<Phase>("idle");
  const listeningRef = useRef(false);
  const voiceInputRef = useRef(false);
  const quickRef = useRef(true);
  const stopRecRef = useRef<(() => void) | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ringStopRef = useRef<(() => void) | null>(null);
  const startRef = useRef(0);
  const savingRef = useRef(false);
  const payloadRef = useRef<Record<string, unknown> | null>(null);
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  const autostartRef = useRef(false);
  const demoIndexRef = useRef(0);
  const demoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const demoAutoRef = useRef(false);
  const demoPausedRef = useRef(false);
  const demoSpeedRef = useRef(1);
  const demoIdRef = useRef<DemoScenarioId | null>(null);

  useEffect(() => {
    const voice = new SaharaVoice();
    voiceRef.current = voice;
    const supported = speechRecognitionSupported();
    // Browser capabilities are only knowable after mount (the server render has no window).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSttSupported(supported);
    setVoiceInput(supported);
    voiceInputRef.current = supported;
    const t = setInterval(() => setVoiceName(voice.describeVoice()), 1000);
    setVoiceName(voice.describeVoice());
    const runs = runIdRef;
    return () => {
      clearInterval(t);
      runs.current++;
      voice.cancel();
      stopRecRef.current?.();
      ringStopRef.current?.();
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    };
  }, []);

  const setPhaseBoth = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const elapsed = () => (startRef.current ? nowMs() - startRef.current : 0);

  const commit = (state: EngineState) => {
    engineRef.current = state;
    setEngine(state);
    if (state.keypadMode) setShowKeypad(true);
  };

  const appendLine = (line: TranscriptLine, mergeCount = false) => {
    const cur = transcriptRef.current;
    if (mergeCount && mergeCountRef.current && cur.length) {
      const last = cur[cur.length - 1];
      transcriptRef.current = [
        ...cur.slice(0, -1),
        { ...last, text: `${last.text} ${line.text}`, alt: `${last.alt ?? ""} ${line.alt ?? ""}`.trim() },
      ];
    } else {
      transcriptRef.current = [...cur, line];
    }
    mergeCountRef.current = mergeCount;
    setTranscript(transcriptRef.current);
  };

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = null;
  };

  const armSilenceTimer = () => {
    if (demoAutoRef.current && !demoPausedRef.current) return;
    clearSilenceTimer();
    setSilenceDeadline(nowMs() + SILENCE_TIMEOUT_MS);
    silenceTimerRef.current = setTimeout(() => onSilence(), SILENCE_TIMEOUT_MS);
  };

  const stopListening = () => {
    listeningRef.current = false;
    setListening(false);
    clearSilenceTimer();
    setSilenceDeadline(null);
    stopRecRef.current?.();
    stopRecRef.current = null;
    setMicActive(false);
    setInterim("");
  };

  const startRecognition = () => {
    const voice = voiceRef.current;
    if (!voice) return;
    stopRecRef.current?.();
    let gotFinal = false;
    setMicActive(true);
    stopRecRef.current = voice.listen({
      onInterim: (t) => {
        setInterim(t);
        armSilenceTimer();
      },
      onFinal: (heard) => {
        gotFinal = true;
        handleInput(
          { type: "utterance", text: heard.text, alternatives: heard.alternatives, confidence: heard.confidence },
          { text: heard.text, via: "voice", confidence: heard.confidence },
        );
      },
      onError: (err) => {
        if (err === "no-speech" || err === "aborted") return;
        voiceInputRef.current = false;
        setVoiceInput(false);
        setMicActive(false);
        setNotice(
          err === "not-allowed" || err === "service-not-allowed"
            ? "Microphone permission was blocked. Use the buttons, typing or keypad below. · माइक की अनुमति नहीं मिली — नीचे बटन दबाइए।"
            : `Speech recognition unavailable (${err}). Use the buttons, typing or keypad below. · नीचे बटन या कीपैड इस्तेमाल करें।`,
        );
      },
      onEnd: () => {
        setMicActive(false);
        if (!gotFinal && listeningRef.current && voiceInputRef.current) {
          setTimeout(() => {
            if (listeningRef.current && voiceInputRef.current) startRecognition();
          }, 250);
        }
      },
    });
  };

  const startListening = () => {
    listeningRef.current = true;
    setListening(true);
    setInterim("");
    if (!(demoAutoRef.current && !demoPausedRef.current)) armSilenceTimer();
    if (voiceInputRef.current) startRecognition();
  };

  const clearDemoTimer = () => {
    if (demoTimerRef.current) clearTimeout(demoTimerRef.current);
    demoTimerRef.current = null;
  };

  const syncSpeakerToVoice = (speakerMuted: boolean, { cancelAudio = false } = {}) => {
    if (!voiceRef.current) return;
    voiceRef.current.muted = speakerMuted;
    if (cancelAudio && speakerMuted) voiceRef.current.cancel();
  };

  const setSpeakerMuted = (next: boolean) => {
    setMuted(next);
    syncSpeakerToVoice(next, { cancelAudio: next });
  };

  const cancelJudgeDemo = () => {
    clearDemoTimer();
    demoAutoRef.current = false;
    demoIndexRef.current = 0;
    demoIdRef.current = null;
    setDemoId(null);
    setDemoPaused(false);
    demoPausedRef.current = false;
    if (voiceRef.current) {
      voiceRef.current.simulatedPace = 1;
      voiceRef.current.muted = muted;
    }
  };

  const intentBadge = (meta: ReturnType<typeof inferStepMeta>) => {
    if (meta.redFlag) return `RED FLAG: ${meta.redFlag}`;
    if (meta.keypadFallback) return "keypad fallback";
    if (meta.misheardStrike) return `misheard #${meta.misheardStrike}`;
    if (meta.matchedIntent) return `intent: ${meta.matchedIntent}`;
    return undefined;
  };

  const scheduleDemoTurn = () => {
    clearDemoTimer();
    if (!demoAutoRef.current || demoPausedRef.current || phaseRef.current !== "active") return;
    const scenario = demoIdRef.current ? scenarioById(demoIdRef.current) : null;
    if (!scenario) return;
    const turn = scenario.turns[demoIndexRef.current];
    if (!turn) return;
    const delay = (turn.pauseAfterSaharaMs ?? 1200) / demoSpeedRef.current;
    demoTimerRef.current = setTimeout(() => {
      if (!demoAutoRef.current || demoPausedRef.current) return;
      if (turn.event.type === "silence") onSilenceDemo();
      else handleInput(turn.event, { text: turn.displayText, via: turn.via, confidence: turn.confidence }, true);
      demoIndexRef.current += 1;
      if (demoIndexRef.current >= scenario.turns.length) demoAutoRef.current = false;
    }, delay);
  };

  function onSilenceDemo() {
    const st = engineRef.current;
    if (phaseRef.current !== "active" || !st || !st.awaiting) return;
    stopListening();
    appendLine({ speaker: "system", text: "8 second tak koi jawab nahi · No response for 8 seconds", at: elapsed() });
    const before = st;
    const res = step(st, { type: "silence" });
    const meta = inferStepMeta(before, res.state, { type: "silence" });
    setIvrStage(meta.ivrStage);
    commit(res.state);
    void process(res.lines, res.state);
  }

  const process = async (lines: SpokenLine[], state: EngineState) => {
    const voice = voiceRef.current!;
    const run = ++runIdRef.current;
    if (!lines.some((l) => l.exercise) && state.awaiting !== "feedback" && state.awaiting !== "pain_probe") {
      setExercise(null);
      setCount(null);
    }
    setSpeaking(true);
    for (const line of lines) {
      if (run !== runIdRef.current) return;
      if (line.exercise) {
        setExercise(line.exercise);
        setCount(null);
      }
      if (line.count) setCount(line.count);
      setCaption(line);
      appendLine({ speaker: "sahara", text: line.text, alt: line.alt, at: elapsed() }, line.kind === "count");
      await voice.speak(line);
      if (run !== runIdRef.current) return;
      await sleep(line.pauseAfterMs * (quickRef.current ? 0.6 : 1));
    }
    if (run !== runIdRef.current) return;
    setSpeaking(false);
    const st = engineRef.current!;
    if (st.ended) void finish();
    else if (st.awaiting) {
      startListening();
      if (demoAutoRef.current && !demoPausedRef.current) scheduleDemoTurn();
    }
  };

  function handleInput(
    evt: EngineEvent,
    display: { text: string; via: InputVia; confidence?: number },
    fromDemo = false,
  ) {
    const st = engineRef.current;
    if (phaseRef.current !== "active" || !st || !st.awaiting || st.ended) return;
    if (!fromDemo && !listeningRef.current) return;
    if (!fromDemo) cancelJudgeDemo();
    stopListening();
    runIdRef.current++;
    voiceRef.current?.cancel();
    const before = st;
    const res = step(st, evt);
    const meta = inferStepMeta(before, res.state, evt, display.confidence);
    setIvrStage(meta.ivrStage);
    appendLine({
      speaker: "elder",
      text: display.text,
      at: elapsed(),
      via: display.via,
      confidence: display.confidence,
      intentBadge: intentBadge(meta),
      ivrBadge: meta.ivrStage,
    });
    commit(res.state);
    void process(res.lines, res.state);
  }

  function onSilence() {
    const st = engineRef.current;
    if (phaseRef.current !== "active" || !st || !st.awaiting) return;
    stopListening();
    appendLine({ speaker: "system", text: "8 second tak koi jawab nahi · No response for 8 seconds", at: elapsed() });
    const res = step(st, { type: "silence" });
    commit(res.state);
    void process(res.lines, res.state);
  }

  const save = async () => {
    setSaveError(null);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadRef.current),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `Server responded ${res.status}`);
      setResult(await res.json());
      setWaDispatch(true);
      setIvrStage("wa_dispatch");
    } catch (err) {
      setSaveError((err as Error).message || "Could not save the session");
    }
    cancelJudgeDemo();
    setPhaseBoth("ended");
  };

  async function finish() {
    if (savingRef.current) return;
    savingRef.current = true;
    stopListening();
    setSpeaking(false);
    setPhaseBoth("saving");
    const st = engineRef.current!;
    payloadRef.current = {
      status: st.status,
      routine: st.routine,
      painBefore: st.painBefore,
      painAfter: st.painAfter,
      exercisesDone: st.exercisesDone,
      exercisesTotal: st.exercises.length,
      exercises: st.completedIds,
      redFlag: st.redFlag,
      concerns: st.concerns,
      tomorrowConfirmed: st.tomorrowConfirmed,
      keypadUsed: st.keypadUsed,
      transcript: transcriptRef.current,
      startedAt: new Date(startRef.current || nowMs()).toISOString(),
      endedAt: new Date().toISOString(),
    };
    await save();
  }

  const resetCall = () => {
    cancelJudgeDemo();
    runIdRef.current++;
    voiceRef.current?.cancel();
    stopListening();
    ringStopRef.current?.();
    engineRef.current = null;
    transcriptRef.current = [];
    mergeCountRef.current = false;
    savingRef.current = false;
    startRef.current = 0;
    setEngine(null);
    setTranscript([]);
    setCaption(null);
    setExercise(null);
    setCount(null);
    setResult(null);
    setSaveError(null);
    setCallInfo(null);
    setShowKeypad(false);
    setStartedAt(null);
    setIvrStage("ringing");
    setWaDispatch(false);
    setPhaseBoth("idle");
  };

  const startJudgeDemo = (id: DemoScenarioId) => {
    cancelJudgeDemo();
    setQuick(true);
    quickRef.current = true;
    demoIndexRef.current = 0;
    demoAutoRef.current = true;
    demoIdRef.current = id;
    setDemoId(id);
    setDemoPaused(false);
    demoPausedRef.current = false;
    setMuted(true);
    setVoiceInput(false);
    voiceInputRef.current = false;
    voiceRef.current?.unlock();
    if (voiceRef.current) voiceRef.current.muted = true;
    ring();
    window.setTimeout(() => {
      if (voiceRef.current) {
        voiceRef.current.muted = true;
        voiceRef.current.simulatedPace = 0.35;
      }
      accept();
    }, 900);
  };

  const ring = () => {
    if (!elder) return;
    voiceRef.current?.unlock();
    setNotice(null);
    setPhaseBoth("ringing");
    setIvrStage("ringing");
    ringStopRef.current?.();
    ringStopRef.current = muted ? null : playRingtone();
    fetch("/api/calls", { method: "POST" })
      .then((r) => r.json())
      .then((d: { detail?: string }) => setCallInfo(d.detail ?? null))
      .catch(() => setCallInfo("Demo mode: the call runs in this browser."));
  };

  const accept = () => {
    if (!elder) return;
    ringStopRef.current?.();
    ringStopRef.current = null;
    const voice = voiceRef.current!;
    voice.unlock();
    voice.muted = muted;
    voice.simulatedPace = demoAutoRef.current ? 0.35 : 1;
    quickRef.current = quick;
    const st = createEngine({
      salutation: elder.salutation,
      condition: elder.condition,
      language: elder.language,
      callTime: elder.callTime,
      quick,
    });
    transcriptRef.current = [];
    startRef.current = nowMs();
    setStartedAt(startRef.current);
    savingRef.current = false;
    setPhaseBoth("active");
    setIvrStage("answered");
    const res = step(st, { type: "start" });
    commit(res.state);
    void process(res.lines, res.state);
  };

  const decline = () => {
    ringStopRef.current?.();
    ringStopRef.current = null;
    if (!elder) return;
    engineRef.current = step(
      createEngine({ salutation: elder.salutation, condition: elder.condition, language: elder.language, callTime: elder.callTime }),
      { type: "hangup" },
    ).state;
    startRef.current = nowMs();
    transcriptRef.current = [{ speaker: "system", text: "Call not answered · कॉल नहीं उठाया", at: 0 }];
    setTranscript(transcriptRef.current);
    void finish();
  };

  const hangUp = () => {
    const st = engineRef.current;
    if (!st || phaseRef.current !== "active") return;
    const midExercise = !listeningRef.current;
    runIdRef.current++;
    voiceRef.current?.cancel();
    stopListening();
    appendLine({ speaker: "system", text: "Call ended early · कॉल बीच में काटी", at: elapsed() });
    commit(step(st, { type: "hangup", midExercise }).state);
    void finish();
  };

  const sendText = (text: string, via: InputVia) => {
    const clean = text.trim();
    if (!clean) return;
    handleInput({ type: "utterance", text: clean, confidence: 1 }, { text: clean, via });
  };

  const pressKey = (key: string) => handleInput({ type: "keypad", key }, { text: `Keypad ${key}`, via: "keypad" });

  const toggleMute = () => setSpeakerMuted(!muted);

  const toggleMic = () => {
    const next = !voiceInput;
    setVoiceInput(next);
    voiceInputRef.current = next;
    if (next && listeningRef.current) startRecognition();
    if (!next) {
      stopRecRef.current?.();
      stopRecRef.current = null;
      setMicActive(false);
    }
  };

  useEffect(() => {
    keyHandlerRef.current = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (phaseRef.current === "active" && /^[0-9*#]$/.test(e.key)) {
        e.preventDefault();
        pressKey(e.key);
      }
    };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyHandlerRef.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    demoPausedRef.current = demoPaused;
  }, [demoPaused]);

  useEffect(() => {
    demoSpeedRef.current = demoSpeed;
  }, [demoSpeed]);

  useEffect(() => {
    if (!elder || autostartRef.current) return;
    autostartRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const demo = params.get("demo") as DemoScenarioId | null;
    if (demo && scenarioById(demo)) {
      const t = setTimeout(() => startJudgeDemo(demo), 0);
      return () => clearTimeout(t);
    }
    if (params.get("start") === "1") {
      const t = setTimeout(() => ring(), 0);
      return () => clearTimeout(t);
    }
  });

  const clock = useCallClock(phase === "active" ? startedAt : null);

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-muted-foreground">
        <Loader2 className="size-8 animate-spin" aria-label="Loading" />
      </div>
    );
  }
  if (error || !elder) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle className="text-xl">Could not load the elder&apos;s profile</CardTitle>
          <CardDescription>{error ?? "No profile found."}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="h-11 px-4 text-base" onClick={() => refresh()}>
            Try again · फिर कोशिश करें
          </Button>
        </CardContent>
      </Card>
    );
  }

  const kind = engine?.awaiting ? expectKind(engine.awaiting) : null;
  const condition = CONDITION_LABELS[elder.condition];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
      <section aria-label="Phone call" className="mx-auto w-full max-w-[420px]">
        <div className="relative overflow-hidden rounded-[2.5rem] border-[10px] border-stone-900 bg-gradient-to-b from-stone-900 via-[#3b1d12] to-stone-950 text-white shadow-2xl">
          <div className="mx-auto mt-2 h-5 w-28 rounded-full bg-black/80" aria-hidden />
          <div className="flex min-h-[640px] flex-col px-5 pt-4 pb-6">
            <div className="text-center">
              <p className="text-sm text-white/60">
                {phase === "ringing" ? "Incoming call · कॉल आ रही है" : phase === "active" ? `Connected · ${clock}` : "Sahara call simulator"}
              </p>
              <div
                className={cn(
                  "mx-auto mt-4 grid size-24 place-items-center rounded-full bg-gradient-to-br from-orange-400 to-rose-600 text-4xl font-bold shadow-lg",
                  phase === "ringing" && "animate-ring-pulse",
                  speaking && phase === "active" && "ring-8 ring-orange-400/30",
                )}
              >
                स
              </div>
              <h2 className="mt-3 text-2xl font-bold">Sahara · सहारा</h2>
              <p className="text-white/70">
                {phase === "idle" ? `Calling ${elder.salutation} at ${formatPhone(elder.phone)}` : `with ${elder.salutation} (${elder.name})`}
              </p>
            </div>

            {phase === "idle" && (
              <div className="mt-6 flex flex-1 flex-col gap-4">
                <div className="space-y-3 rounded-2xl bg-white/10 p-4 text-base">
                  <label className="flex items-center justify-between gap-3">
                    <span>
                      Speak aloud <span className="text-sm text-white/60">· आवाज़ में बोले</span>
                    </span>
                    <Switch checked={!muted} onCheckedChange={(v) => setSpeakerMuted(!v)} aria-label="Speak aloud" />
                  </label>
                  <label className="flex items-center justify-between gap-3">
                    <span>
                      Use microphone <span className="text-sm text-white/60">· माइक</span>
                      {!sttSupported && <span className="block text-xs text-amber-300">Not supported in this browser — use buttons</span>}
                    </span>
                    <Switch checked={voiceInput} disabled={!sttSupported} onCheckedChange={(v) => { setVoiceInput(v); voiceInputRef.current = v; }} aria-label="Use microphone" />
                  </label>
                  <label className="flex items-center justify-between gap-3">
                    <span>
                      Short demo <span className="text-sm text-white/60">· 3 reps each</span>
                    </span>
                    <Switch checked={quick} onCheckedChange={setQuick} aria-label="Short demo" />
                  </label>
                  <p className="text-sm text-white/60">Voice: {voiceName}</p>
                </div>
                <div className="order-first rounded-2xl bg-amber-400/20 p-3 ring-1 ring-amber-300/40 lg:order-none">
                  <p className="text-sm font-bold text-amber-100">Judge Demo · जज डेमो</p>
                  <p className="mt-1 text-sm text-white/75">One-click autoplay, no keys, no mic. Speaker mutes for speed; tap any reply to take over.</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {DEMO_SCENARIOS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => startJudgeDemo(s.id)}
                        className="rounded-xl bg-white/15 px-2.5 py-2 text-left text-sm leading-tight font-semibold transition-colors hover:bg-white/25"
                      >
                        {s.title}
                        <span className="block font-normal text-white/60">{s.titleHi}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={ring}
                  className="mt-auto flex h-16 items-center justify-center gap-3 rounded-full bg-emerald-500 text-xl font-bold text-white shadow-lg transition hover:bg-emerald-400 focus-visible:ring-4 focus-visible:ring-emerald-200"
                >
                  <Phone className="size-6" aria-hidden /> Start call now · अभी कॉल करें
                </button>
              </div>
            )}

            {phase === "ringing" && (
              <div className="mt-auto space-y-6">
                {callInfo && <p className="text-center text-sm text-white/60">{callInfo}</p>}
                <p className="text-center text-white/80">On a real phone this rings even a keypad phone. Tap Accept to answer as {elder.salutation}.</p>
                <div className="flex items-center justify-around">
                  <button type="button" onClick={decline} className="flex flex-col items-center gap-2" aria-label="Decline call">
                    <span className="grid size-18 place-items-center rounded-full bg-red-600 hover:bg-red-500">
                      <PhoneOff className="size-8" aria-hidden />
                    </span>
                    <span className="text-sm">Decline</span>
                  </button>
                  <button type="button" onClick={accept} className="flex flex-col items-center gap-2" aria-label="Accept call">
                    <span className="grid size-18 animate-ring-pulse place-items-center rounded-full bg-emerald-500 hover:bg-emerald-400">
                      <Phone className="size-8" aria-hidden />
                    </span>
                    <span className="text-sm">Accept · उठाएँ</span>
                  </button>
                </div>
              </div>
            )}

            {phase === "active" && demoId && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs">
                <span className="font-semibold text-amber-200">Autoplay: {scenarioById(demoId)?.title}</span>
                <button
                  type="button"
                  className="rounded-full bg-white/20 px-2 py-1 font-semibold"
                  onClick={() => {
                    const next = !demoPaused;
                    setDemoPaused(next);
                    demoPausedRef.current = next;
                    if (!next) scheduleDemoTurn();
                    else clearDemoTimer();
                  }}
                >
                  {demoPaused ? "Resume" : "Pause"}
                </button>
                {[1, 1.5, 2].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    className={cn("rounded-full px-2 py-1", demoSpeed === sp ? "bg-orange-500 font-bold" : "bg-white/15")}
                    onClick={() => setDemoSpeed(sp)}
                  >
                    {sp}×
                  </button>
                ))}
                <button type="button" className="rounded-full bg-white/15 px-2 py-1" onClick={cancelJudgeDemo}>
                  Manual
                </button>
              </div>
            )}

            {phase === "active" && (
              <div className="mt-5 flex flex-1 flex-col gap-4">
                {caption && (
                  <div className={cn("rounded-2xl p-4", caption.kind === "alert" ? "bg-red-600" : "bg-white/10")} aria-live="polite">
                    <p className="text-xl leading-snug font-semibold">{caption.text}</p>
                    <p className="mt-1 text-base text-white/70">{caption.alt}</p>
                  </div>
                )}
                {exercise && <ExerciseCard exercise={exercise} count={count} />}
                {listening && (
                  <div className="flex items-center justify-between rounded-2xl bg-emerald-950/60 px-4 py-2 text-sm ring-1 ring-emerald-500/40">
                    <span className="flex items-center gap-2">
                      <ListeningBars active={micActive} />
                      {micActive ? "Listening… · सुन रही हूँ" : "Waiting for reply · जवाब का इंतज़ार"}
                    </span>
                    {silenceDeadline && <SilenceCountdown deadline={silenceDeadline} />}
                  </div>
                )}
                {interim && <p className="text-center text-white/80 italic">&ldquo;{interim}&rdquo;</p>}
                {kind && listening && !showKeypad && (
                  <div className="grid grid-cols-2 gap-2">
                    {QUICK_REPLIES[kind].map((q) => (
                      <button
                        key={q.text}
                        type="button"
                        onClick={() => sendText(q.text, "tap")}
                        className={cn(
                          "min-h-14 rounded-2xl px-3 py-2 text-base leading-tight font-semibold transition-colors",
                          q.tone === "danger" ? "bg-red-600 hover:bg-red-500" : q.tone === "muted" ? "bg-white/15 hover:bg-white/25" : "bg-orange-500 hover:bg-orange-400",
                        )}
                      >
                        {q.label}
                        <span className="block text-sm font-normal opacity-85">{q.hi}</span>
                      </button>
                    ))}
                  </div>
                )}
                {showKeypad && <Keypad expect={listening ? (engine?.awaiting ?? null) : null} onKey={pressKey} />}
                {!listening && speaking && !exercise && (
                  <p className="text-center text-sm text-white/50">Sahara is speaking… · सहारा बोल रही है</p>
                )}
                <div className="mt-auto flex items-center justify-around pt-2">
                  <button type="button" onClick={toggleMute} className="flex flex-col items-center gap-1 text-xs" aria-pressed={muted}>
                    <span className="grid size-14 place-items-center rounded-full bg-white/15 hover:bg-white/25">
                      {muted ? <VolumeX className="size-6" aria-hidden /> : <Volume2 className="size-6" aria-hidden />}
                    </span>
                    {muted ? "Unmute" : "Speaker"}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMic}
                    disabled={!sttSupported}
                    className="flex flex-col items-center gap-1 text-xs disabled:opacity-40"
                    aria-pressed={voiceInput}
                  >
                    <span className="grid size-14 place-items-center rounded-full bg-white/15 hover:bg-white/25">
                      {voiceInput ? <Mic className="size-6" aria-hidden /> : <MicOff className="size-6" aria-hidden />}
                    </span>
                    {voiceInput ? "Mic on" : "Mic off"}
                  </button>
                  <button type="button" onClick={() => setShowKeypad((k) => !k)} className="flex flex-col items-center gap-1 text-xs" aria-pressed={showKeypad}>
                    <span className={cn("grid size-14 place-items-center rounded-full hover:bg-white/25", showKeypad ? "bg-white text-stone-900" : "bg-white/15")}>
                      <Grid3x3 className="size-6" aria-hidden />
                    </span>
                    Keypad
                  </button>
                  <button type="button" onClick={hangUp} className="flex flex-col items-center gap-1 text-xs" aria-label="End call">
                    <span className="grid size-14 place-items-center rounded-full bg-red-600 hover:bg-red-500">
                      <PhoneOff className="size-6" aria-hidden />
                    </span>
                    End
                  </button>
                </div>
              </div>
            )}

            {phase === "saving" && (
              <div className="mt-10 flex flex-1 flex-col items-center gap-3 text-white/80">
                <Loader2 className="size-8 animate-spin" aria-hidden />
                <p>Saving the session and messaging {elder.familyName}…</p>
              </div>
            )}

            {phase === "ended" && (
              <div className="mt-8 flex flex-1 flex-col items-center gap-4 text-center">
                <p className="text-xl font-semibold">Call ended · कॉल समाप्त</p>
                {saveError ? (
                  <>
                    <p className="text-red-300">Could not save: {saveError}</p>
                    <Button className="h-12 px-5 text-base" onClick={() => void save()}>
                      Retry saving
                    </Button>
                  </>
                ) : (
                  <p className="text-white/70">Summary sent to {elder.familyName} on WhatsApp.</p>
                )}
                <button
                  type="button"
                  onClick={resetCall}
                  className="mt-auto flex h-14 w-full items-center justify-center gap-2 rounded-full bg-emerald-500 text-lg font-bold hover:bg-emerald-400"
                >
                  <Phone className="size-5" aria-hidden /> New call · नई कॉल
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="min-w-0 space-y-4" aria-label="Call details">
        {(phase === "active" || phase === "saving" || phase === "ended") && (
          <TelecomStatusBar stage={ivrStage} dispatching={waDispatch} halted={Boolean(engine?.redFlag)} />
        )}
        {notice && (
          <div className="rounded-2xl bg-amber-100 p-4 text-amber-950 ring-1 ring-amber-300" role="status">
            {notice}
          </div>
        )}

        {phase === "ended" && result && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">Today&apos;s result · आज का नतीजा</CardTitle>
              </CardHeader>
              <CardContent>
                <CallResult
                  session={result.session}
                  messages={result.messages}
                  alerts={result.alerts}
                  familyName={elder.familyName}
                  onCallAgain={resetCall}
                />
              </CardContent>
            </Card>
            <ProviderEventLogPanel limit={6} />
          </>
        )}

        {phase === "idle" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">
                Today&apos;s call for {elder.salutation} · आज की कॉल
              </CardTitle>
              <CardDescription className="text-base">
                {condition.en} · {condition.hi} — {LANGUAGE_LABELS[elder.language].en}, daily at {formatClock(elder.callTime)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-base">
              <p>
                Sahara greets {elder.salutation}, checks pain, guides 4 exercises with spoken counting, asks after each one if it felt okay, and
                sends {elder.familyName} a WhatsApp summary.
              </p>
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                <li>Answer by speaking Hindi/Hinglish (Chrome or Edge), tapping the big buttons, typing, or the keypad (keys 1/2/3 work too).</li>
                <li>Try saying or tapping &ldquo;chakkar aa raha hai&rdquo; after an exercise to see the safety stop and urgent family alert.</li>
                <li>Type something unclear twice to see the keypad fallback; stay silent 8 seconds to hear &ldquo;aap wahan hain?&rdquo;</li>
              </ul>
              <Link href="/setup" className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4 text-base")}>
                Change details · बदलें
              </Link>
            </CardContent>
          </Card>
        )}

        {(phase === "active" || phase === "saving" || phase === "ended") && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-xl">Live transcript · बातचीत</CardTitle>
              {engine?.keypadMode && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-900">Keypad mode</span>}
            </CardHeader>
            <CardContent>
              <div className="max-h-[420px] overflow-y-auto pr-1">
                <Transcript lines={transcript} elderLabel={elder.salutation} />
              </div>
              {phase === "active" && (
                <form
                  className="mt-4 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    sendText(typed, "typed");
                    setTyped("");
                  }}
                >
                  <Input
                    value={typed}
                    onChange={(e) => {
                      setTyped(e.target.value);
                      if (listeningRef.current) armSilenceTimer();
                    }}
                    placeholder="Type a reply, e.g. haan ji / thoda / theek hai"
                    className="h-12 text-base md:text-base"
                    aria-label="Type the elder's reply"
                  />
                  <Button type="submit" className="h-12 px-4" aria-label="Send reply" disabled={!listening}>
                    <Send aria-hidden />
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        )}

        {phase === "active" && (
          <Card size="sm">
            <CardHeader>
              <CardTitle>Demo tools · जाँच के लिए</CardTitle>
              <CardDescription>Trigger edge cases without waiting.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button variant="outline" className="h-10 px-3 text-sm" onClick={() => onSilence()} disabled={!listening}>
                Simulate 8s silence
              </Button>
              <Button variant="outline" className="h-10 px-3 text-sm" onClick={() => sendText("hmm kya bola", "typed")} disabled={!listening}>
                Send unclear reply
              </Button>
              <Button variant="destructive" className="h-10 px-3 text-sm" onClick={() => sendText("seene mein dard ho raha hai", "typed")} disabled={!listening}>
                Say &ldquo;seene mein dard&rdquo;
              </Button>
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  );
}
