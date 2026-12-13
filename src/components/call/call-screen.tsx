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
import { inferStepMeta, type IvrStage } from "@/lib/conversation/engine-meta";
import { CONDITION_LABELS } from "@/lib/conversation/exercises";
import { LANGUAGE_LABELS } from "@/lib/conversation/language";
import {
  displayElderName,
  displayFamilyName,
  displaySalutation,
  formatDailyCallTime,
} from "@/lib/i18n/persona-display";
import { useAppState } from "@/lib/client/use-app-state";
import { playRingtone, requestMicPermission, SaharaVoice } from "@/lib/client/voice";
import { startStt, sttSupported as speechRecognitionSupported, type SttSession } from "@/lib/client/stt";
import { micCheckToError, micErrorText, MicStatusPanel, type MicStatus } from "./mic-status";
import { callLocaleOptions, engineLocaleForElder, speechBcp47ForCallLocale } from "@/lib/content/call-locales";
import { haltAlertLines, stopOverlayCopy } from "@/lib/content/halt-copy";
import { uiLocaleHtmlLang, type UiLocale } from "@/lib/i18n";
import type { Locale } from "@/lib/content/locales";
import { isEnglishUi, speechLocaleForUi, uiLocaleToEngineLanguage } from "@/lib/i18n";
import { useI18n } from "@/components/i18n-provider";
import { useDebug } from "@/lib/debug";
import { GATEWAY_L2_FALLBACK_MESSAGE } from "@/lib/client/gateway-client";
import { cn } from "@/lib/utils";
import type { Alert, InputVia, SessionRecord, TranscriptLine, WhatsAppMessage } from "@/lib/types";
import {
  CallKeypad,
  CallResult,
  JudgeTurnRail,
  Keypad,
  QUICK_REPLIES,
  RepCounter,
  SilenceLine,
} from "./call-parts";
import { ExercisePlate, exercisePlateId } from "./exercise-plate";
import { shouldOpenSafetyOverlay } from "./call-safety-ui";
import { SafetyStop, type SafetyStopAlertState } from "./safety-stop";
import { TelecomStatusBar } from "./telecom-status-bar";
import { redFlagLabelFor } from "@/lib/summary";
import { SpokenLine as SpokenLineView } from "@/components/voice/spoken-line";
import { VoiceLine, ListeningRing } from "@/components/call/voice-line";
import { useMicRmsLevel } from "@/lib/client/use-mic-rms";
import { activateSafetyStop, clearSafetyStop } from "@/lib/safety-stop-dom";
import {
  createCallTransport,
  fetchGatewayStreamUrl,
  type CallScreenMode,
  type CallTransport,
} from "@/lib/client/gateway-client";
import { BargeInController } from "@/lib/conversation/barge-in";
import { reportVoiceToVoiceMs } from "@/lib/client/report-latency";
import { GatewayPlaybackQueue } from "@/lib/client/gateway-playback";
import { saharaTranscriptText } from "@/lib/voice/sahara-transcript-text";
import type { GatewayMirrorEvent } from "@/lib/voice/gateway-mirror";

export type { CallScreenMode };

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

export function CallScreen({ mode = "local" }: { mode?: CallScreenMode }) {
  const { data, error, loading, refresh } = useAppState();
  const { locale, t, pick } = useI18n();
  const debug = useDebug();
  const sessionLanguage = uiLocaleToEngineLanguage(locale);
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
  const [, setInterim] = useState("");
  const [micStatus, setMicStatus] = useState<MicStatus>({ kind: "idle" });
  const [silenceDeadline, setSilenceDeadline] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [showKeypad, setShowKeypad] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [offlineVoiceChip, setOfflineVoiceChip] = useState(false);
  const [gatewayLive, setGatewayLive] = useState(false);
  const [callInfo, setCallInfo] = useState<string | null>(null);
  const [result, setResult] = useState<SaveResult | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [ivrStage, setIvrStage] = useState<IvrStage>("ringing");
  const [waDispatch, setWaDispatch] = useState(false);
  const [sttSupported, setSttSupported] = useState(false);
  const [voiceInput, setVoiceInput] = useState(false);
  const [muted, setMuted] = useState(false);
  const [quick, setQuick] = useState(true);
  const [voiceName, setVoiceName] = useState("");
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [simCallLocalePick, setSimCallLocalePick] = useState<Locale | null>(null);
  const [safetyOverlay, setSafetyOverlay] = useState(false);
  const [safetyKind, setSafetyKind] = useState<"red_flag" | "user_stop">("red_flag");
  const [soundTick, setSoundTick] = useState(0);
  const rmsLevel = useMicRmsLevel(micActive && listening, soundTick);
  const stopAnnounce = safetyOverlay ? t("call.stopLiveAnnounce") : "";
  const [lastJudgeLine, setLastJudgeLine] = useState<TranscriptLine | undefined>();
  const [monitorNote, setMonitorNote] = useState<string | null>(null);

  const listenStartedRef = useRef<number | null>(null);
  const voiceToVoiceStartRef = useRef<number | null>(null);
  /** True once the gateway reported a normal end of call; its socket close is then expected. */
  const gatewayEndedRef = useRef(false);
  const bargeInRef = useRef<BargeInController | null>(null);
  const transportRef = useRef<CallTransport | null>(null);
  const gatewayLiveRef = useRef(false);
  const gatewayConnectLockRef = useRef(false);
  const gatewayCallIdRef = useRef<string | null>(null);
  const gatewayPlaybackRef = useRef<GatewayPlaybackQueue | null>(null);

  const simCallLocaleFor = (el: NonNullable<typeof elder>) =>
    simCallLocalePick ?? engineLocaleForElder(el.language, el.callLocale);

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
  const recRetryRef = useRef(0);
  const noSpeechRef = useRef(0);
  const sttRef = useRef<SttSession | null>(null);
  const recStartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ringStopRef = useRef<(() => void) | null>(null);
  const startRef = useRef(0);
  const savingRef = useRef(false);
  const payloadRef = useRef<Record<string, unknown> | null>(null);
  const keyHandlerRef = useRef<(e: KeyboardEvent) => void>(() => {});
  const autostartRef = useRef(false);
  useEffect(() => {
    const v = voiceRef.current;
    if (v) v.speechLocale = speechLocaleForUi(locale);
  }, [locale]);

  useEffect(() => {
    const voice = new SaharaVoice();
    voice.speechLocale = speechLocaleForUi(locale);
    voiceRef.current = voice;
    bargeInRef.current = new BargeInController(() => {
      runIdRef.current++;
      voice.cancel();
    });
    const supported = speechRecognitionSupported();
    // Browser capabilities are only knowable after mount (the server render has no window).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSttSupported(supported);
    setVoiceInput(supported);
    voiceInputRef.current = supported;
    setMuted(false);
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
    // Mount-only: one voice engine per screen. Locale changes are synced by the effect above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  const disconnectGateway = () => {
    gatewayLiveRef.current = false;
    setGatewayLive(false);
    gatewayPlaybackRef.current?.cancel();
    gatewayPlaybackRef.current = null;
    transportRef.current?.disconnect();
    transportRef.current = null;
    gatewayCallIdRef.current = null;
  };

  const handleGatewayMirror = (evt: GatewayMirrorEvent) => {
    if (!elder) return;
    const callLoc = simCallLocaleFor(elder);
    if (evt.type === "play") {
      gatewayPlaybackRef.current?.enqueue({
        promptId: evt.promptId ?? evt.clipId,
        text: evt.text,
        alt: evt.alt,
      });
      const shown = saharaTranscriptText(callLoc, evt.text, evt.alt);
      setCaption({ text: evt.text, alt: evt.alt ?? "", speak: evt.text, kind: "speech", pauseAfterMs: 0 });
      appendLine({ speaker: "sahara", text: shown, at: elapsed() });
    }
    if (evt.type === "transcript") {
      if (mode === "monitor") setMonitorNote(`${evt.speaker}: ${evt.text}`);
      if (evt.speaker === "elder") {
        // voice_to_voice starts when the elder stopped speaking, not when the transcript arrived.
        // Only real spoken turns count (a "ruko" barge-in or keypad turn has no end-of-speech mark).
        voiceToVoiceStartRef.current = typeof evt.sttLagMs === "number" ? nowMs() - evt.sttLagMs : null;
        const line = { speaker: "elder" as const, text: evt.text, at: evt.at || elapsed(), via: "voice" as const };
        appendLine(line);
        setLastJudgeLine(line);
      } else {
        const shown = saharaTranscriptText(callLoc, evt.text, evt.alt);
        appendLine({ speaker: "sahara", text: shown, at: evt.at || elapsed() });
      }
    }
    if (evt.type === "n-best") {
      setLastJudgeLine((prev) =>
        prev
          ? { ...prev, alt: evt.hypotheses.join(" · ") }
          : {
              speaker: "elder",
              text: evt.hypotheses[0] ?? "",
              alt: evt.hypotheses.join(" · "),
              at: 0,
              via: "voice",
            },
      );
    }
    if (evt.type === "halt") {
      gatewayPlaybackRef.current?.cancel();
      activateSafetyStop();
      setSafetyOverlay(true);
      setSafetyKind("user_stop");
    }
    if (evt.type === "safety" && evt.decision.startsWith("tier1")) {
      gatewayPlaybackRef.current?.cancel();
      activateSafetyStop();
      setSafetyOverlay(true);
      setSafetyKind("red_flag");
    }
    if (evt.type === "ended") gatewayEndedRef.current = true;
    if (evt.type === "ended" && mode === "monitor") setMonitorNote(`ended: ${evt.status}`);
  };

  const connectGatewayAfterAccept = async (): Promise<boolean> => {
    if (mode !== "gateway" || offlineVoiceChip || !elder) return false;
    if (gatewayLiveRef.current && transportRef.current) return true;
    if (gatewayConnectLockRef.current) return false;
    gatewayConnectLockRef.current = true;
    try {
      const q = new URLSearchParams(window.location.search);
      const persona = q.get("persona") ?? simCallLocaleFor(elder);
      const stream = await fetchGatewayStreamUrl({ elderId: elder.id, persona });
      if (!stream?.wsUrl) {
        setOfflineVoiceChip(true);
        return false;
      }
      if (gatewayCallIdRef.current === stream.callId && transportRef.current) return true;
      disconnectGateway();
      gatewayEndedRef.current = false;
      gatewayCallIdRef.current = stream.callId;
      const voice = voiceRef.current!;
      gatewayPlaybackRef.current = new GatewayPlaybackQueue(
        voice,
        () => simCallLocaleFor(elder),
        setSpeaking,
        () => {
          const start = voiceToVoiceStartRef.current;
          if (start != null) {
            reportVoiceToVoiceMs(Math.max(0, nowMs() - start), "browser-l1");
            voiceToVoiceStartRef.current = null;
          }
        },
      );
      const transport = createCallTransport("gateway", handleGatewayMirror, {
        gatewayUrl: stream.wsUrl,
        enableMic: true,
        onFallback: (reason) => {
          // The gateway closes the socket itself after a normal end (e.g. after "ruko"):
          // let the queued goodbye/stop line finish and don't show "Offline voice".
          if (gatewayEndedRef.current) return;
          setOfflineVoiceChip(true);
          gatewayLiveRef.current = false;
          gatewayPlaybackRef.current?.cancel();
          if (reason === GATEWAY_L2_FALLBACK_MESSAGE && debug) setMonitorNote(reason);
        },
      });
      transportRef.current = transport;
      transport.connect();
      gatewayLiveRef.current = true;
      setGatewayLive(true);
      return true;
    } finally {
      gatewayConnectLockRef.current = false;
    }
  };

  useEffect(() => {
    if (mode !== "monitor") return;
    const transport = createCallTransport("monitor", handleGatewayMirror);
    transportRef.current = transport;
    transport.connect();
    return () => {
      transport.disconnect();
      transportRef.current = null;
    };
    // Monitor rail only; gateway WSS opens after accept.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, elder?.id]);

  useEffect(() => () => disconnectGateway(), []);

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = null;
  };

  const armSilenceTimer = () => {
    clearSilenceTimer();
    setSilenceDeadline(nowMs() + SILENCE_TIMEOUT_MS);
    silenceTimerRef.current = setTimeout(() => onSilence(), SILENCE_TIMEOUT_MS);
  };

  const stopListening = () => {
    listeningRef.current = false;
    if (recStartTimerRef.current) clearTimeout(recStartTimerRef.current);
    recStartTimerRef.current = null;
    setListening(false);
    clearSilenceTimer();
    setSilenceDeadline(null);
    stopRecRef.current?.();
    stopRecRef.current = null;
    setMicActive(false);
    setInterim("");
  };

  const micFailed = (err: string) => {
    voiceInputRef.current = false;
    setVoiceInput(false);
    setMicActive(false);
    setMicStatus({ kind: "error", code: err, text: micErrorText(err, pick) });
  };

  const startRecognition = (immediate = false) => {
    if (gatewayLiveRef.current) return;
    stopRecRef.current?.();
    stopRecRef.current = null;
    if (recStartTimerRef.current) clearTimeout(recStartTimerRef.current);
    recStartTimerRef.current = null;
    const go = () => {
      recStartTimerRef.current = null;
      if (!listeningRef.current || !voiceInputRef.current) return;
      let gotFinal = false;
      const lang = voiceRef.current?.speechLocale ?? "hi-IN";
      const fallback = lang === "hi-IN" ? "en-IN" : "hi-IN";
      setMicStatus((m) => (m.kind === "heard" || m.kind === "hint" ? m : { kind: "starting" }));
      const session = startStt(
        {
          onAudioStart: () => {
            recRetryRef.current = 0;
            setMicActive(true);
            setMicStatus((m) => (m.kind === "heard" || m.kind === "hint" ? m : { kind: "listening" }));
          },
          onSound: () => {
            noSpeechRef.current = 0;
            setSoundTick((n) => n + 1);
          },
          onInterim: (t) => {
            noSpeechRef.current = 0;
            setSoundTick((n) => n + 1);
            setInterim(t);
            setMicStatus({ kind: "listening", text: t });
            bargeInRef.current?.onPartial(t);
            armSilenceTimer();
          },
          onFinal: (heard) => {
            gotFinal = true;
            noSpeechRef.current = 0;
            setMicStatus({ kind: "heard", text: heard.text });
            handleInput(
              { type: "utterance", text: heard.text, alternatives: heard.alternatives, confidence: heard.confidence },
              {
                text: heard.text,
                via: "voice",
                confidence: heard.confidence,
                nBest: [heard.text, ...(heard.alternatives ?? [])].filter(Boolean),
              },
            );
          },
          onLangFallback: (from, to) => {
            setMicStatus({
              kind: "hint",
              code: "language-not-supported",
              text: pick(`This browser can't recognise ${from}; listening in ${to} instead.`, `यह ब्राउज़र ${from} नहीं पहचानता; ${to} में सुन रही हूँ।`),
            });
          },
          onError: (err) => {
            if (err === "aborted") return;
            if (err === "no-speech") {
              noSpeechRef.current += 1;
              if (noSpeechRef.current >= 2) {
                setMicStatus({
                  kind: "hint",
                  code: "no-speech",
                  text: pick(
                    "The mic is on but I can't hear you. Tap the green Speak button and talk close to the laptop, or open the mic test.",
                    "माइक चालू है पर आवाज़ नहीं आ रही। हरा 'बोलिए' बटन दबाकर पास से बोलिए, या माइक टेस्ट खोलिए।",
                  ),
                });
              }
              return; // onEnd restarts it
            }
            if (err === "network" && recRetryRef.current < 3) {
              recRetryRef.current += 1;
              setMicStatus({ kind: "starting", text: pick("Reconnecting to speech service…", "आवाज़ सेवा से दोबारा जुड़ रही हूँ…") });
              return; // onEnd restarts it
            }
            micFailed(err);
          },
          onEnd: () => {
            setMicActive(false);
            if (sttRef.current === session) sttRef.current = null;
            if (!gotFinal && listeningRef.current && voiceInputRef.current) startRecognition();
          },
        },
        lang,
        fallback,
      );
      sttRef.current = session;
      stopRecRef.current = () => session.abort();
    };
    // A tap on "Speak" starts the recognizer inside the gesture. Auto-listen after Sahara speaks waits a
    // moment so Chrome has released the previous session (back-to-back starts often end as "aborted").
    if (immediate) go();
    else recStartTimerRef.current = setTimeout(go, 300);
  };

  /** Push-to-talk: stop Sahara talking, release the mic, and start recognition right inside the tap. */
  const pushToTalk = () => {
    const st = engineRef.current;
    if (phaseRef.current !== "active" || !st || !st.awaiting || st.ended) return;
    if (listeningRef.current && sttRef.current && micActive) {
      sttRef.current.stop(); // deliver what was heard so far
      return;
    }
    runIdRef.current++;
    voiceRef.current?.cancel();
    setSpeaking(false);
    recRetryRef.current = 0;
    noSpeechRef.current = 0;
    voiceInputRef.current = true;
    setVoiceInput(true);
    listeningRef.current = true;
    setListening(true);
    setInterim("");
    setMicStatus({ kind: "starting" });
    armSilenceTimer();
    startRecognition(true);
  };

  const startListening = () => {
    listeningRef.current = true;
    listenStartedRef.current = nowMs();
    setListening(true);
    setInterim("");
    armSilenceTimer();
    if (voiceInputRef.current) startRecognition();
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

  const intentBadge = (meta: ReturnType<typeof inferStepMeta>) => {
    if (!debug) return undefined;
    if (meta.redFlag) return `RED FLAG: ${meta.redFlag}`;
    if (meta.keypadFallback) return "keypad fallback";
    if (meta.misheardStrike) return `misheard #${meta.misheardStrike}`;
    if (meta.matchedIntent) return `intent: ${meta.matchedIntent}`;
    return undefined;
  };

  const process = async (lines: SpokenLine[], state: EngineState) => {
    const voice = voiceRef.current!;
    const run = ++runIdRef.current;
    if (!lines.some((l) => l.exercise) && state.awaiting !== "feedback" && state.awaiting !== "pain_probe") {
      setExercise(null);
      setCount(null);
    }
    setSpeaking(true);
    voice.prefetch(lines);
    for (const line of lines) {
      if (run !== runIdRef.current) return;
      if (line.exercise) {
        setExercise(line.exercise);
        setCount(null);
      }
      if (line.count) setCount(line.count);
      setCaption(line);
      appendLine({ speaker: "sahara", text: line.text, alt: line.alt, at: elapsed() }, line.kind === "count");
      const v2vStart = voiceToVoiceStartRef.current;
      if (v2vStart != null) {
        voice.onPlaybackStart = () => {
          const ms = Math.max(0, nowMs() - v2vStart);
          reportVoiceToVoiceMs(ms, "browser");
          voiceToVoiceStartRef.current = null;
        };
      }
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
    }
  };

  function handleInput(
    evt: EngineEvent,
    display: { text: string; via: InputVia; confidence?: number; nBest?: string[] },
    fromDemo = false,
  ) {
    const st = engineRef.current;
    if (phaseRef.current !== "active" || !st || st.ended) return;
    const isStopKey = evt.type === "keypad" && evt.key === "9";
    if (!isStopKey && !st.awaiting) return;
    if (!fromDemo && !listeningRef.current && evt.type !== "keypad") return;
    if (evt.type === "keypad" && evt.key === "9") {
      activateSafetyStop();
      setSafetyOverlay(true);
      setSafetyKind("user_stop");
      runIdRef.current++;
      voiceRef.current?.cancel();
    }
    stopListening();
    const turnLatencyMs =
      listenStartedRef.current != null ? Math.max(0, nowMs() - listenStartedRef.current) : undefined;
    listenStartedRef.current = null;
    voiceToVoiceStartRef.current = nowMs();
    runIdRef.current++;
    voiceRef.current?.cancel();
    const before = st;
    const res = step(st, evt);
    if (shouldOpenSafetyOverlay(before, res.state, evt)) {
      activateSafetyStop();
      setSafetyOverlay(true);
      setSafetyKind(res.state.redFlag ? "red_flag" : "user_stop");
    }
    const meta = inferStepMeta(before, res.state, evt, display.confidence);
    setIvrStage(meta.ivrStage);
    const elderLine: TranscriptLine = {
      speaker: "elder",
      text: display.text,
      at: elapsed(),
      via: display.via,
      confidence: display.confidence,
      intentBadge: intentBadge(meta),
      ivrBadge: meta.ivrStage,
      nBest: display.nBest,
      turnLatencyMs,
    };
    appendLine(elderLine);
    setLastJudgeLine(elderLine);
    commit(res.state);
    void process(res.lines, res.state);
  }

  function onSilence() {
    const st = engineRef.current;
    if (phaseRef.current !== "active" || !st || !st.awaiting) return;
    stopListening();
    appendLine({ speaker: "system", text: "call.noResponse", at: elapsed() });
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
    setPhaseBoth("ended");
  };

  async function finish() {
    if (savingRef.current || !elder) return;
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
      ...(st.ledgerOutcome
        ? {
            ledger: {
              outcome: st.ledgerOutcome,
              method: st.keypadUsed ? ("keypad" as const) : ("voice" as const),
              locale: simCallLocaleFor(elder),
              evidence: st.ledgerEvidence,
              routineSummaries: st.routineSummaries,
            },
          }
        : {}),
    };
    await save();
  }

  const resetCall = () => {
    runIdRef.current++;
    disconnectGateway();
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
    clearSafetyStop();
    setSafetyOverlay(false);
    setSafetyKind("red_flag");
    setLastJudgeLine(undefined);
    setMonitorNote(null);
    setPhaseBoth("idle");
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
      .catch(() => setCallInfo(pick("Demo mode: the call runs in this browser.", "डेमो मोड: कॉल इसी ब्राउज़र में चलती है।")));
  };

  const accept = () => {
    if (!elder) return;
    ringStopRef.current?.();
    ringStopRef.current = null;
    const voice = voiceRef.current!;
    voice.unlock();
    if (voiceInputRef.current) {
      recRetryRef.current = 0;
      setMicStatus({ kind: "idle" });
      void requestMicPermission().then((r) => {
        if (r !== "granted") micFailed(micCheckToError(r));
      });
    }
    voice.muted = muted;
    voice.simulatedPace = 1;
    voice.speechLocale = speechBcp47ForCallLocale(simCallLocaleFor(elder));
    quickRef.current = quick;
    const st = createEngine({
      salutation: elder.salutation,
      condition: elder.condition,
      language: sessionLanguage,
      locale: simCallLocaleFor(elder),
      callTime: elder.callTime,
      quick,
      limits: elder.limits,
      familyName: elder.familyName,
      ledgerConsentGranted: !!data?.consent,
      sessionDate: new Date().toISOString().slice(0, 10),
    });
    transcriptRef.current = [];
    startRef.current = nowMs();
    setStartedAt(startRef.current);
    savingRef.current = false;
    setPhaseBoth("active");
    setIvrStage("answered");
    void (async () => {
      const gatewayOk = mode === "gateway" && !offlineVoiceChip ? await connectGatewayAfterAccept() : false;
      if (gatewayOk) {
        commit(st);
        listeningRef.current = true;
        setListening(true);
        setMicActive(true);
        return;
      }
      const res = step(st, { type: "start" });
      commit(res.state);
      void process(res.lines, res.state);
    })();
  };

  const decline = () => {
    ringStopRef.current?.();
    ringStopRef.current = null;
    if (!elder) return;
    engineRef.current = step(
      createEngine({
        salutation: elder.salutation,
        condition: elder.condition,
        language: sessionLanguage,
        locale: simCallLocaleFor(elder),
        callTime: elder.callTime,
      }),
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
    transportRef.current?.sendHangup?.();
    disconnectGateway();
    voiceRef.current?.cancel();
    stopListening();
    appendLine({ speaker: "system", text: "Call ended early · कॉल बीच में काटी", at: elapsed() });
    commit(step(st, { type: "hangup", midExercise }).state);
    void finish();
  };

  const sendText = (text: string, via: InputVia) => {
    const clean = text.trim();
    if (!clean) return;
    if (gatewayLiveRef.current && transportRef.current?.sendUtterance) {
      transportRef.current.sendUtterance(clean);
      appendLine({ speaker: "elder", text: clean, at: elapsed(), via });
      return;
    }
    handleInput({ type: "utterance", text: clean, confidence: 1 }, { text: clean, via });
  };

  const pressKey = (key: string) => {
    if (gatewayLiveRef.current && transportRef.current?.sendDtmf) {
      transportRef.current.sendDtmf(key);
      appendLine({ speaker: "elder", text: `${t("call.keypad")} ${key}`, at: elapsed(), via: "keypad" });
      return;
    }
    handleInput({ type: "keypad", key }, { text: `${t("call.keypad")} ${key}`, via: "keypad" });
  };

  const toggleMute = () => setSpeakerMuted(!muted);

  const toggleMicOn = () => {
    if (!voiceInputRef.current) toggleMic();
  };

  const toggleMic = () => {
    const next = !voiceInput;
    setVoiceInput(next);
    voiceInputRef.current = next;
    if (next) {
      recRetryRef.current = 0;
      noSpeechRef.current = 0;
      setMicStatus({ kind: "idle" });
      if (listeningRef.current) {
        // Start recognition inside this tap; Chrome asks for the mic itself if it needs to.
        startRecognition(true);
      } else {
        void requestMicPermission().then((r) => {
          if (r !== "granted") micFailed(micCheckToError(r));
        });
      }
    }
    if (!next) {
      setMicStatus({ kind: "off" });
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
    if (!elder || autostartRef.current) return;
    if (new URLSearchParams(window.location.search).get("start") !== "1") return;
    autostartRef.current = true;
    // Browsers only allow speech after a tap on this page. Coming from the landing demo button
    // we have one, so auto-answer; on a cold reload just ring and let the elder tap Accept.
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
    const canAutoAnswer = !activation || activation.hasBeenActive;
    const t1 = window.setTimeout(() => {
      ring();
      if (canAutoAnswer) window.setTimeout(() => accept(), 900);
    }, 200);
    return () => clearTimeout(t1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elder]);

  const clock = useCallClock(phase === "active" ? startedAt : null);

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center text-muted-foreground">
        <Loader2 className="size-8 animate-spin" aria-label={pick("Loading", "लोड हो रहा है")} />
      </div>
    );
  }
  if (error || !elder) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle className="text-xl">{pick("Could not load the profile", "प्रोफ़ाइल नहीं खुली")}</CardTitle>
          <CardDescription>{error ?? pick("No profile found.", "कोई प्रोफ़ाइल नहीं मिली।")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="h-11 px-4 text-base" onClick={() => refresh()}>
            {pick("Try again", "फिर कोशिश करें")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const kind = engine?.awaiting ? expectKind(engine.awaiting) : null;
  const condition = CONDITION_LABELS[elder.condition];
  const exerciseTotal = engine?.exercises.length ?? 4;
  const exerciseIndex = engine ? Math.min(engine.exerciseIndex, exerciseTotal - 1) : 0;
  const stopAlertState: SafetyStopAlertState = phase === "saving" ? "sending" : waDispatch || result ? "sent" : "idle";
  const showOfflineVoice = offlineVoiceChip || mode === "local";
  const modeChip = showOfflineVoice
    ? t("voice.offlineClips")
    : mode === "gateway"
      ? t("voice.bySarvam")
      : mode === "monitor"
        ? t("call.modeMonitor")
        : t("call.modeBrowser");

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,440px)_minmax(340px,1fr)] lg:items-start">
      <section aria-label="Phone call" className="mx-auto w-full max-w-[440px] justify-self-center xl:justify-self-start">
        <p className="mb-2 hidden text-caption font-semibold text-ink-2 lg:block" data-testid="call-mode-chip">
          {modeChip}
          {debug && mode !== "local" && monitorNote ? ` · ${monitorNote}` : null}
        </p>
        <div className="surface-call relative overflow-hidden rounded-device border-[10px] border-black bg-call-bg text-call-text shadow-device max-lg:rounded-none max-lg:border-0 max-lg:shadow-none">
          <div aria-live="assertive" className="sr-only">
            {stopAnnounce}
          </div>
          <div className="mx-auto mt-2 h-5 w-28 rounded-full bg-black/80" aria-hidden />
          <div className="flex min-h-[640px] flex-col px-5 pt-4 pb-6">
            {phase !== "active" && (
              <div className="text-center">
                <p className="text-sm text-call-text-2">
                  {phase === "ringing"
                    ? pick("Incoming call", "कॉल आ रही है")
                    : pick("Sahara call simulator", "सहारा कॉल सिम्युलेटर")}
                </p>
                <div
                  className={cn(
                    "mx-auto mt-4 grid size-24 place-items-center rounded-full bg-neem-700 font-deva text-4xl font-semibold text-sheet",
                    phase === "ringing" && "motion-safe:animate-ring-pulse",
                  )}
                >
                  स
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold">{pick("Sahara", "सहारा")}</h2>
                <p className="text-call-text-2">
                  {phase === "idle"
                    ? pick(
                        `Today's browser call for ${displaySalutation(locale, elder.salutation)}`,
                        `${displaySalutation(locale, elder.salutation)} · आज की ब्राउज़र कॉल`,
                      )
                    : `${displaySalutation(locale, elder.salutation)} (${displayElderName(locale, elder.name)})`}
                </p>
              </div>
            )}

            {phase === "idle" && (
              <div className="mt-6 flex flex-1 flex-col gap-4">
                <div className="space-y-3 rounded-2xl bg-white/10 p-4 text-base">
                  <label className="block text-sm text-white/80">
                    {pick("Call language (simulator)", "कॉल भाषा (सिम्युलेटर)")}
                    <select
                      data-testid="call-locale-select"
                      className="mt-1 w-full rounded-lg border border-white/20 bg-black/30 px-3 py-2 text-base text-white"
                      value={simCallLocaleFor(elder)}
                      onChange={(e) => setSimCallLocalePick(e.target.value as Locale)}
                    >
                      {callLocaleOptions({ simulator: true }).map((opt) => (
                        <option key={opt.id} value={opt.id} disabled={!opt.selectable}>
                          {opt.native} {opt.beta ? `(Beta · ${opt.status})` : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center justify-between gap-3">
                    <span>{pick("Speak aloud", "आवाज़ में बोलें")}</span>
                    <Switch checked={!muted} onCheckedChange={(v) => setSpeakerMuted(!v)} aria-label={pick("Speak aloud", "आवाज़ में बोलें")} />
                  </label>
                  <label className="flex items-center justify-between gap-3">
                    <span>
                      {pick("Use microphone", "माइक चालू")}
                      {!sttSupported && (
                        <span className="block text-xs text-white/60">
                          {pick("Not supported in this browser — use the buttons", "इस ब्राउज़र में नहीं चलता — बटन इस्तेमाल करें")}
                        </span>
                      )}
                    </span>
                    <Switch checked={voiceInput} disabled={!sttSupported} onCheckedChange={(v) => { setVoiceInput(v); voiceInputRef.current = v; }} aria-label={pick("Use microphone", "माइक चालू")} />
                  </label>
                  <label className="flex items-center justify-between gap-3">
                    <span>
                      {pick("Short demo", "छोटा डेमो")} <span className="text-sm text-white/60">· {pick("3 reps each", "हर कसरत 3 बार")}</span>
                    </span>
                    <Switch checked={quick} onCheckedChange={setQuick} aria-label={pick("Short demo", "छोटा डेमो")} />
                  </label>
                  <p className="text-sm text-white/60">
                    {mode === "gateway" && !offlineVoiceChip ? t("voice.bySarvam") : t("voice.offlineClips")}
                    {debug && voiceName ? ` · ${voiceName}` : null}
                  </p>
                </div>
                <p className="rounded-2xl border border-[#0D7C66]/50 bg-[#0D7C66]/15 p-3 text-sm leading-relaxed text-white">
                  {pick(
                    "Turn on the speaker and mic, accept the call, then answer out loud. The buttons are only a backup.",
                    "स्पीकर और माइक चालू रखें, कॉल उठाएँ, फिर बोलकर जवाब दें। बटन सिर्फ़ बैकअप हैं।",
                  )}
                </p>
                <button
                  type="button"
                  onClick={ring}
                  className="mt-auto flex h-16 items-center justify-center gap-3 rounded-2xl bg-[#0D7C66] text-xl font-medium text-white transition-colors hover:bg-[#0a6b58] focus-visible:ring-4 focus-visible:ring-[#5CC8AE]/40"
                >
                  <Phone className="size-6" aria-hidden /> {pick("Start call now", "अभी कॉल करें")}
                </button>
              </div>
            )}

            {phase === "ringing" && (
              <div className="mt-auto space-y-6">
                {callInfo && <p className="text-center text-sm text-white/60">{callInfo}</p>}
                <p className="text-center text-sm leading-relaxed text-call-text-2">
                  {t("honest.callToday")} {t("honest.callNext")}
                </p>
                <div className="flex items-center justify-around">
                  <button type="button" onClick={decline} className="flex flex-col items-center gap-2" aria-label={pick("Decline call", "कॉल काटें")}>
                    <span className="grid size-18 place-items-center rounded-full bg-laal-600 hover:bg-laal-700">
                      <PhoneOff className="size-8" aria-hidden />
                    </span>
                    <span className="text-sm">{t("call.decline")}</span>
                  </button>
                  <button type="button" onClick={accept} className="flex flex-col items-center gap-2" aria-label={pick("Accept call", "कॉल उठाएँ")}>
                    <span className="grid size-18 animate-ring-pulse place-items-center rounded-full bg-[#0D7C66] transition-colors hover:bg-[#0a6b58]">
                      <Phone className="size-8" aria-hidden />
                    </span>
                    <span className="text-sm">{t("call.accept")}</span>
                  </button>
                </div>
              </div>
            )}

            {phase === "active" && (
              <div className="mt-5 flex flex-1 flex-col gap-4">
                <div className="flex items-center justify-between gap-2 text-small text-call-text-2">
                  <span className="inline-flex items-center gap-2 font-deva font-semibold text-call-text">
                    <span className={cn("size-2 rounded-full", speaking ? "bg-neem-300" : listening ? "bg-dhoop-500" : "bg-call-line")} aria-hidden />
                    {pick("Call in progress", "कॉल चालू")}
                    <span className="font-mono font-normal tabular-nums">{clock}</span>
                  </span>
                  <Link
                    href="/elder/sos"
                    className="min-h-11 rounded-md bg-laal-600 px-3 py-2 font-deva text-small font-semibold text-white"
                  >
                    {pick("Help · 112", "मदद · 112")}
                  </Link>
                </div>

                <div className="flex gap-1">
                  {Array.from({ length: exerciseTotal }, (_, i) => (
                    <span
                      key={i}
                      className={cn("h-1.5 flex-1 rounded-full", i <= exerciseIndex ? "bg-neem-300" : "bg-call-line")}
                      aria-hidden
                    />
                  ))}
                </div>
                <p className="text-sm text-call-text-2">
                  {pick(`Exercise ${exerciseIndex + 1}/${exerciseTotal}`, `कसरत ${exerciseIndex + 1}/${exerciseTotal}`)}
                </p>

                {(engine?.awaiting === "consent_ledger" || engine?.awaiting === "consent") && (
                  <div data-testid="consent-ledger-step" className="rounded-md border border-neem-300/40 bg-call-surface p-4 text-center">
                    <p className="text-lg font-semibold">{pick("First-call consent", "पहली कॉल — सहमति")}</p>
                    <p className="mt-3 font-display text-3xl font-semibold" lang="hi">
                      हाँ · 1
                    </p>
                    <p className="font-display text-3xl font-semibold" lang="hi">
                      नहीं · 2
                    </p>
                    <p className="mt-2 text-sm text-call-text-2">
                      {pick('0 or "ab phone mat karna" stops future calls', '0 या “अब फ़ोन मत करना” से आगे कॉल बंद')}
                    </p>
                  </div>
                )}

                {(engine?.awaiting === "gate_q1" || engine?.awaiting === "gate_q2" || engine?.awaiting === "gate_fall") && (
                  <div className="rounded-md border border-dhoop-500/40 bg-call-surface px-4 py-3 text-center text-sm text-call-text-2">
                    {pick("Readiness check · answer 1 yes · 2 no", "तैयारी जाँच · हाँ = 1 · नहीं = 2")}
                  </div>
                )}

                {caption && elder && (
                  <SpokenLineView
                    locale={locale}
                    spoken={caption.text}
                    display={caption.alt}
                    surface="elder"
                    callLocale={simCallLocaleFor(elder)}
                    dark
                    speakProgress={speaking ? 0.65 : 1}
                    className={caption.kind === "alert" ? "rounded-md bg-[#B42318]/20 p-3" : undefined}
                  />
                )}

                {exercise && (
                  <>
                    <h3 className="font-deva text-title font-semibold text-call-text" lang="hi">
                      {exercise.name}
                    </h3>
                    <p className="text-small text-call-text-2">
                      {exercise.english}
                    </p>
                    <div className="flex items-end gap-3 rounded-md bg-call-surface p-3">
                      <ExercisePlate
                        id={exercisePlateId(exercise.english)}
                        pose="loop"
                        animate
                        className="w-20"
                      />
                      {count ? (
                        <RepCounter value={count.value} total={count.total} unit={count.unit} word={caption?.alt?.split(" ")[0]} />
                      ) : (
                        <RepCounter value={0} total={5} unit="reps" />
                      )}
                    </div>
                  </>
                )}

                {listening && (
                  <div className="space-y-2 rounded-md bg-call-surface px-4 py-3">
                    <div className="flex items-center gap-3 text-sm">
                      <ListeningRing active={micActive} level={rmsLevel} />
                      <div className="min-w-0 flex-1">
                        <VoiceLine level={rmsLevel} label={micActive ? pick("Listening…", "सुन रही हूँ…") : undefined} />
                        {!micActive ? (
                          <p className="text-center text-sm text-call-text-2">{pick("Waiting for your reply", "जवाब का इंतज़ार")}</p>
                        ) : null}
                      </div>
                    </div>
                    {silenceDeadline ? <SilenceLine deadline={silenceDeadline} /> : null}
                  </div>
                )}

                <CallKeypad
                  expect={engine?.awaiting ?? null}
                  onKey={pressKey}
                  disabled={!engine || engine.ended}
                />
                {sttSupported && <MicStatusPanel status={micStatus} listening={listening} voiceInput={voiceInput} pick={pick} onRetry={toggleMicOn} />}
                {sttSupported && (engine?.awaiting || gatewayLive) && !engine?.ended && (
                  <button
                    type="button"
                    onClick={pushToTalk}
                    data-testid="push-to-talk"
                    className={cn(
                      "flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl px-4 text-lg font-semibold transition-colors",
                      listening && micActive ? "bg-white text-[#0D7C66] ring-4 ring-[#5CC8AE]/60" : "bg-[#0D7C66] text-white hover:bg-[#0a6553]",
                    )}
                  >
                    <Mic className="size-6" aria-hidden />
                    {listening && micActive ? pick("Listening… tap when done", "सुन रही हूँ… बोलकर दबाएँ") : pick("बोलिए · Tap to speak", "बोलिए · बोलने के लिए दबाएँ")}
                  </button>
                )}
                {kind && listening && !showKeypad && (
                  <div className="grid grid-cols-2 gap-2">
                    {QUICK_REPLIES[kind].map((q) => (
                      <button
                        key={q.text}
                        type="button"
                        onClick={() => sendText(q.text, "tap")}
                        className={cn(
                          "min-h-14 rounded-2xl px-3 py-2 text-base leading-tight font-medium transition-colors",
                          q.tone === "danger" ? "bg-[#B42318] hover:bg-[#9b1e14]" : q.tone === "muted" ? "bg-white/15 hover:bg-white/25" : "bg-[#F5EFE6] text-[#2A2118] hover:bg-white",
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
                  <p className="text-center text-sm text-white/50">{pick("Sahara is speaking…", "सहारा बोल रही है…")}</p>
                )}
                <div className="mt-auto flex items-center justify-around pt-2">
                  <button type="button" onClick={toggleMute} className="flex flex-col items-center gap-1 text-xs" aria-pressed={muted}>
                    <span className="grid size-14 place-items-center rounded-full bg-white/15 hover:bg-white/25">
                      {muted ? <VolumeX className="size-6" aria-hidden /> : <Volume2 className="size-6" aria-hidden />}
                    </span>
                    {muted ? t("call.speakerOff") : t("call.speakerOn")}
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
                    {voiceInput ? t("call.micOn") : t("call.micOff")}
                  </button>
                  <button type="button" onClick={() => setShowKeypad((k) => !k)} className="flex flex-col items-center gap-1 text-xs" aria-pressed={showKeypad}>
                    <span className={cn("grid size-14 place-items-center rounded-full hover:bg-white/25", showKeypad ? "bg-white text-stone-900" : "bg-white/15")}>
                      <Grid3x3 className="size-6" aria-hidden />
                    </span>
                    {t("call.keypad")}
                  </button>
                  <button type="button" onClick={hangUp} className="flex flex-col items-center gap-1 text-xs" aria-label={pick("End call", "कॉल काटें")}>
                    <span className="grid size-14 place-items-center rounded-full bg-laal-600 hover:bg-laal-700">
                      <PhoneOff className="size-6" aria-hidden />
                    </span>
                    {pick("End", "काटें")}
                  </button>
                </div>
              </div>
            )}

            {phase === "saving" && (
              <div className="mt-10 flex flex-1 flex-col items-center gap-3 text-white/80">
                <Loader2 className="size-8 animate-spin" aria-hidden />
                <p>{pick(`Saving the session and messaging ${elder.familyName}…`, `सेशन सेव हो रहा है, ${elder.familyName} को संदेश जा रहा है…`)}</p>
              </div>
            )}

            {safetyOverlay && (phase === "active" || phase === "saving") && (() => {
              const callLoc = simCallLocaleFor(elder);
              const halt = haltAlertLines(callLoc);
              const overlay = stopOverlayCopy(callLoc, { familyName: elder.familyName });
              return (
              <SafetyStop
                kind={safetyKind}
                reason={
                  engine?.redFlag
                    ? redFlagLabelFor(engine.redFlag.category, callLoc)
                    : halt.stopRest.spoken
                }
                haltPrimary={halt.stopNow.spoken}
                haltSecondary={halt.stopNow.display}
                haltLang={uiLocaleHtmlLang(callLoc as UiLocale).split("-")[0]}
                callLocale={callLoc}
                showRomanSubtitle={callLoc === "hi-Latn"}
                overlay={overlay}
                quote={engine?.redFlag?.quote}
                familyName={elder.familyName}
                familyPhone={elder.familyWhatsapp}
                alertState={stopAlertState}
                pick={pick}
                onEndCall={hangUp}
              />
              );
            })()}

            {phase === "ended" && (
              <div className="mt-8 flex flex-1 flex-col items-center gap-4 text-center">
                <p className="text-xl font-semibold">{pick("Call ended", "कॉल समाप्त")}</p>
                {saveError ? (
                  <>
                    <p className="text-red-300">{pick("Could not save", "सेव नहीं हुआ")}: {saveError}</p>
                    <Button className="h-12 px-5 text-base" onClick={() => void save()}>
                      {pick("Retry saving", "फिर से सेव करें")}
                    </Button>
                  </>
                ) : (
                  <p className="text-white/70">
                    {pick(
                      `Summary sent to ${displayFamilyName(locale, elder.familyName)} on WhatsApp.`,
                      `${displayFamilyName(locale, elder.familyName)} को WhatsApp पर सारांश भेजा गया।`,
                    )}
                  </p>
                )}
                <button
                  type="button"
                  onClick={resetCall}
                  className="mt-auto flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#0D7C66] text-lg font-medium transition-colors hover:bg-[#0a6b58]"
                >
                  <Phone className="size-5" aria-hidden /> {pick("New call", "नई कॉल")}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="min-w-0 w-full space-y-4 xl:max-w-none" aria-label="Call details">
        <div className="hidden lg:block">
          <h2 className="font-display text-2xl font-semibold">{pick("Today's exercise", "आज की कसरत")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {pick("Today: call runs in this browser.", "आज: कॉल इसी ब्राउज़र में।")}{" "}
            {pick("Next: ordinary phone call.", "आगे: साधारण फ़ोन कॉल।")}
          </p>
          <JudgeTurnRail line={lastJudgeLine} pick={pick} />
        </div>
        {(phase === "active" || phase === "saving" || phase === "ended") && (
          <TelecomStatusBar
            stage={ivrStage}
            dispatching={waDispatch}
            halted={Boolean(engine?.redFlag || safetyOverlay)}
            gatherTag={elder ? speechBcp47ForCallLocale(simCallLocaleFor(elder)) : "hi-IN"}
          />
        )}
        {notice && (
          <div className="rounded-2xl bg-[#F3EEE6] p-4 text-[#2A2118] ring-1 ring-[#2A2118]/10" role="status">
            {notice}
          </div>
        )}

        {phase === "ended" && result && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-xl">{pick("Today's result", "आज का नतीजा")}</CardTitle>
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
          </>
        )}

        {phase === "idle" && (
          <Card>
            <CardHeader>
              <CardTitle className="text-xl">
                {pick(
                  `Today's call for ${displaySalutation(locale, elder.salutation)}`,
                  `${displaySalutation(locale, elder.salutation)} की आज की कॉल`,
                )}
              </CardTitle>
              <CardDescription className="text-base">
                {isEnglishUi(locale)
                  ? `${condition.en} · ${LANGUAGE_LABELS[elder.language].en} · ${formatDailyCallTime(locale, elder.callTime)}`
                  : `${condition.hi} · ${LANGUAGE_LABELS[elder.language].hi} · ${formatDailyCallTime(locale, elder.callTime)}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-base">
              <p>
                {pick(
                  `Sahara greets ${displaySalutation(locale, elder.salutation)}, asks about pain, guides 4 chair exercises with spoken counting, checks after each one, and sends ${displayFamilyName(locale, elder.familyName)} a WhatsApp summary.`,
                  `सहारा ${displaySalutation(locale, elder.salutation)} को नमस्ते कहती है, दर्द पूछती है, गिनती के साथ 4 कुर्सी वाली कसरतें कराती है, हर कसरत के बाद हाल पूछती है, और ${displayFamilyName(locale, elder.familyName)} को WhatsApp पर सारांश भेजती है।`,
                )}
              </p>
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                <li>
                  {pick(
                    "Answer by speaking Hindi or Hinglish (Chrome or Edge), tapping the big buttons, typing, or the keypad (keys 1/2/3 on your keyboard work too).",
                    "हिंदी या हिंग्लिश में बोलकर (Chrome या Edge), बड़े बटन दबाकर, टाइप करके या कीपैड से जवाब दें (कीबोर्ड के 1/2/3 भी चलते हैं)।",
                  )}
                </li>
                <li>{t("call.tipRedFlag")}</li>
                <li>
                  {pick(
                    "Give an unclear answer twice to see the keypad fallback; stay silent for 8 seconds to hear “aap wahan hain?”",
                    "दो बार अस्पष्ट जवाब दें तो कीपैड विकल्प आता है; 8 सेकंड चुप रहें तो सहारा पूछती है “आप वहाँ हैं?”",
                  )}
                </li>
              </ul>
              <Link href="/elder/profile" className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4 text-base")}>
                {t("call.profileLink")}
              </Link>
            </CardContent>
          </Card>
        )}

        {(phase === "active" || phase === "saving" || phase === "ended") && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-xl">{t("call.transcript")}</CardTitle>
              {engine?.keypadMode && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-900">{pick("Keypad mode", "कीपैड मोड")}</span>}
            </CardHeader>
            <CardContent>
              <div className="max-h-[420px] overflow-y-auto pr-1" data-testid="transcript">
                <Transcript
                  variant="ledger"
                  lines={transcript}
                  elderLabel={displaySalutation(locale, elder.salutation)}
                  callLocale={elder.callLocale ?? "hi"}
                  latinToggle
                />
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
                    placeholder={pick("Type a reply, e.g. haan ji / thoda / theek hai", "जवाब लिखें, जैसे haan ji / thoda / theek hai")}
                    className="h-12 text-base md:text-base"
                    aria-label={pick("Type the reply", "जवाब लिखें")}
                  />
                  <Button type="submit" className="h-12 px-4" aria-label={pick("Send reply", "जवाब भेजें")} disabled={!listening}>
                    <Send aria-hidden />
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        )}

        {debug && phase === "active" && (
          <Card size="sm">
            <CardHeader className="pb-2">
              <button
                type="button"
                className="flex w-full items-center justify-between text-left"
                onClick={() => setPracticeOpen((o) => !o)}
                aria-expanded={practiceOpen}
              >
                <span>
                  <CardTitle className="text-base">{t("call.practiceTitle")}</CardTitle>
                  <CardDescription className="text-sm">{t("call.practiceSub")}</CardDescription>
                </span>
                <span className="text-sm text-muted-foreground">{practiceOpen ? t("call.practiceHide") : t("call.practiceShow")}</span>
              </button>
            </CardHeader>
            {practiceOpen && (
              <CardContent className="flex flex-wrap gap-2 pt-0">
                <Button variant="outline" className="min-h-11 px-3 text-base" onClick={() => onSilence()} disabled={!listening}>
                  {pick("Simulate 8s silence", "8 सेकंड चुप्पी")}
                </Button>
                <Button variant="outline" className="min-h-11 px-3 text-base" onClick={() => sendText("hmm kya bola", "typed")} disabled={!listening}>
                  {pick("Unclear reply", "अस्पष्ट जवाब")}
                </Button>
                <Button variant="destructive" className="min-h-11 px-3 text-base" onClick={() => sendText("seene mein dard ho raha hai", "typed")} disabled={!listening}>
                  {t("call.redFlagBtn")}
                </Button>
              </CardContent>
            )}
          </Card>
        )}
      </section>
    </div>
  );
}
