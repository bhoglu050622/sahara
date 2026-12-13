"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  LIVE_FIRST_AUDIO_TIMEOUT_MS,
  LIVE_FRAME_H,
  LIVE_FRAME_QUALITY,
  LIVE_FRAME_INTERVAL_MS,
  LIVE_FRAME_W,
  LIVE_MAX_RESUMES,
  LIVE_MODELS,
  LIVE_RESUME_WINDOW_MS,
  LIVE_SESSION_CAP_MS,
  type LiveModel,
} from "./config";
import { GeminiLiveClient } from "./gemini-live-client";
import { createCaptureContext, startPcmCapture, type PcmCapture } from "./pcm-capture";
import { PcmPlayer } from "./pcm-player";
import { nextSpeakingState, type SpeakingState } from "./speaking";
import { INITIAL_LANGUAGE_TRACK, detectTurnLanguage, languageChoiceEvent, nextLanguageTrack, type LanguageTrack } from "./language-track";
import { languageMeta, toSarvamCode, type LanguageChoice, type LiveLanguageControls, type SarvamLangCode } from "./languages";
import { kickoffText } from "./system-prompt";
import type { LiveToolCall, PainLevel } from "./tools";

export type CoachStatus = "idle" | "connecting" | "live" | "fallback" | "ended";
export type CoachMode = LiveModel | "sarvam-fallback" | "offline-clips" | null;

type TokenResponse =
  | { available: true; token: string; model: LiveModel; wsUrl: string; lean?: boolean }
  | { available: false; reason: string; message: string };

export type LiveCoachOptions = {
  getVideo: () => HTMLVideoElement | null;
  onPain: (level: PainLevel, where?: string) => void;
  onRep: (n?: number) => void;
  onEnd: (reason?: string) => void;
  /** Accumulated text of what Papa ji is saying in the current turn (any language). */
  onUserSpeech: (text: string) => void;
  /** Offline last resort: pre-rendered clip URL for an app event, or null. */
  offlineClip: (event: "kickoff" | "rep" | "resume" | "pain" | "end") => string | null;
};

const RESUME_TEXT = "[RESUME] Papa ji is ready again. Gently ask how he feels in his language, then continue slowly.";
const RECONNECT_TEXT = "[reconnected after a short network drop] Continue the session naturally without re-introducing yourself.";

/** Opening line in the language Papa ji picked before Begin (Auto → warm Hindi default). */
function kickoffFor(choice: LanguageChoice): string {
  return kickoffText(choice === "auto" ? null : languageMeta(choice));
}

function eventKind(text: string): "kickoff" | "rep" | "resume" | "pain" | "end" {
  if (text.startsWith("[session start]")) return "kickoff";
  if (text.startsWith("[RESUME]")) return "resume";
  if (text.includes("pain")) return "pain";
  if (text.includes("set complete") || text.startsWith("[end")) return "end";
  return "rep";
}

/**
 * Gemini Live coach with a lowest-latency fallback ladder:
 * gemini-4-live → gemini-3.8-live → /api/v4/coach/turn + Sarvam Bulbul (/api/v4/tts) → offline clips.
 */
export function useLiveCoach(opts: LiveCoachOptions) {
  const [status, setStatus] = useState<CoachStatus>("idle");
  const [mode, setMode] = useState<CoachMode>(null);
  const [speaking, setSpeaking] = useState(false);
  const [caption, setCaption] = useState("");
  const [heard, setHeard] = useState("");
  const [micDenied, setMicDenied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [langTrack, setLangTrack] = useState<LanguageTrack>(INITIAL_LANGUAGE_TRACK);
  const [languageChoice, setLanguageChoiceState] = useState<LanguageChoice>("auto");

  const optsRef = useRef(opts);
  useEffect(() => {
    optsRef.current = opts;
  }, [opts]);

  const playerRef = useRef<PcmPlayer | null>(null);
  const captureCtxRef = useRef<AudioContext | null>(null);
  const captureRef = useRef<PcmCapture | null>(null);
  const clientRef = useRef<GeminiLiveClient | null>(null);
  const handleRef = useRef<string | null>(null);
  const modelIdxRef = useRef(0);
  const resumesRef = useRef<number[]>([]);
  const stoppedRef = useRef(false);
  const endedRef = useRef(true);
  const fallbackRef = useRef(false);
  const micMutedRef = useRef(false);
  const volumeRef = useRef(0.8);
  const frameTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const capTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstAudioTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const speakStateRef = useRef<SpeakingState>({ speaking: false, quietSince: null });
  const newTurnRef = useRef(true);
  const heardRef = useRef("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackBusyRef = useRef(false);
  const fallbackLocaleRef = useRef<string>("hi");
  const historyRef = useRef<string[]>([]);
  const connectGenRef = useRef(0);
  /** Set once a lean (thinkingBudget 0) session is rejected; later tokens use the default setup. */
  const leanRejectedRef = useRef(false);
  const transcriptRef = useRef<{ who: "papa" | "sahara"; text: string }[]>([]);
  const captionAccRef = useRef("");
  const langTrackRef = useRef<LanguageTrack>(INITIAL_LANGUAGE_TRACK);
  const languageChoiceRef = useRef<LanguageChoice>("auto");

  /** Fold one Papa ji turn's language into the detected / previous / switches state. */
  const observeLanguage = useCallback((code: SarvamLangCode | null) => {
    const next = nextLanguageTrack(langTrackRef.current, code);
    if (next === langTrackRef.current) return;
    langTrackRef.current = next;
    setLangTrack(next);
  }, []);

  const kickoff = () => kickoffFor(languageChoiceRef.current);

  const clearFirstAudio = () => {
    if (firstAudioTimerRef.current) clearTimeout(firstAudioTimerRef.current);
    firstAudioTimerRef.current = null;
  };

  const captureFrame = useCallback((): string | null => {
    const video = optsRef.current.getVideo();
    if (!video || video.readyState < 2 || !video.videoWidth) return null;
    const canvas = canvasRef.current ?? (canvasRef.current = document.createElement("canvas"));
    canvas.width = LIVE_FRAME_W;
    canvas.height = LIVE_FRAME_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const scale = Math.max(LIVE_FRAME_W / vw, LIVE_FRAME_H / vh);
    const sw = LIVE_FRAME_W / scale;
    const sh = LIVE_FRAME_H / scale;
    ctx.drawImage(video, (vw - sw) / 2, (vh - sh) / 2, sw, sh, 0, 0, LIVE_FRAME_W, LIVE_FRAME_H);
    return canvas.toDataURL("image/jpeg", LIVE_FRAME_QUALITY).split(",")[1] ?? null;
  }, []);

  const stopFrames = () => {
    if (frameTimerRef.current) clearInterval(frameTimerRef.current);
    frameTimerRef.current = null;
  };

  const startFrames = useCallback(() => {
    stopFrames();
    frameTimerRef.current = setInterval(() => {
      const c = clientRef.current;
      if (!c?.isReady || stoppedRef.current || endedRef.current) return;
      const f = captureFrame();
      if (f) c.sendFrame(f);
    }, LIVE_FRAME_INTERVAL_MS);
  }, [captureFrame]);

  const meterLoop = useCallback(() => {
    const p = playerRef.current;
    const fa = fallbackAudioRef.current;
    const fallbackPlaying = !!fa && !fa.paused && !fa.ended;
    const level = fallbackPlaying ? 0.1 : (p?.level() ?? 0);
    const next = nextSpeakingState(speakStateRef.current, stoppedRef.current ? 0 : level, performance.now());
    if (next.speaking !== speakStateRef.current.speaking) setSpeaking(next.speaking);
    speakStateRef.current = next;
    rafRef.current = requestAnimationFrame(meterLoop);
  }, []);

  /* ---------- fallback: Gemini Flash text + Sarvam Bulbul, then offline clips ---------- */

  const playUrl = useCallback(async (url: string) => {
    const audio = fallbackAudioRef.current ?? (fallbackAudioRef.current = new Audio());
    audio.src = url;
    audio.volume = volumeRef.current;
    await audio.play();
  }, []);

  const fallbackTurn = useCallback(
    async (event: string, utterance?: string) => {
      if (endedRef.current || stoppedRef.current) return;
      if (fallbackBusyRef.current && !event.startsWith("[session start]")) return;
      fallbackBusyRef.current = true;
      try {
        const turn = await fetch("/api/v4/coach/turn", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event,
            utterance,
            langHint: fallbackLocaleRef.current,
            langChoice: languageChoiceRef.current,
            history: historyRef.current.slice(-6),
          }),
          cache: "no-store",
        }).then((r) =>
          r.ok
            ? (r.json() as Promise<{ reply: string; locale: string; detectedLanguage?: string | null }>)
            : Promise.reject(new Error("turn")),
        );
        observeLanguage(toSarvamCode(turn.detectedLanguage));
        fallbackLocaleRef.current = turn.locale;
        historyRef.current.push("Sahara: " + turn.reply);
        transcriptRef.current.push({ who: "sahara", text: turn.reply });
        setCaption(turn.reply);
        const res = await fetch("/api/v4/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: turn.reply, lang: turn.locale }),
          cache: "no-store",
        });
        if (!res.ok) throw new Error("tts");
        if (stoppedRef.current || endedRef.current) return;
        await playUrl(URL.createObjectURL(await res.blob()));
        setMode("sarvam-fallback");
      } catch {
        const clip = optsRef.current.offlineClip(eventKind(event));
        if (clip && !stoppedRef.current) {
          setMode("offline-clips");
          await playUrl(clip).catch(() => undefined);
        }
      } finally {
        fallbackBusyRef.current = false;
      }
    },
    [observeLanguage, playUrl],
  );

  const enterFallback = useCallback(
    (why: string) => {
      if (fallbackRef.current || endedRef.current) return;
      fallbackRef.current = true;
      clearFirstAudio();
      stopFrames();
      clientRef.current?.close();
      clientRef.current = null;
      playerRef.current?.flush();
      setStatus("fallback");
      setMode(typeof navigator !== "undefined" && navigator.onLine === false ? "offline-clips" : "sarvam-fallback");
      setNotice(why);
      void fallbackTurn(kickoff());
    },
    [fallbackTurn],
  );

  /* ---------- Gemini Live ---------- */

  const handleToolCalls = useCallback((client: GeminiLiveClient, calls: LiveToolCall[]) => {
    for (const c of calls) {
      if (c.name === "report_pain") optsRef.current.onPain(c.args.level, c.args.where);
      else if (c.name === "log_rep") optsRef.current.onRep(c.args.n);
      else if (c.name === "end_session") optsRef.current.onEnd(c.args.reason);
    }
    client.sendToolResponses(calls, { ok: true, note: "Logged. Keep speaking in Papa ji's language." });
  }, []);

  const connectModel = useCallback(
    async (idx: number, handle: string | null, openingText: string | null): Promise<void> => {
      if (endedRef.current || fallbackRef.current) return;
      if (idx >= LIVE_MODELS.length) {
        enterFallback("Gemini Live unavailable — using Sahara backup voice.");
        return;
      }
      const gen = ++connectGenRef.current;
      const model = LIVE_MODELS[idx];
      let tok: TokenResponse;
      try {
        tok = (await fetch("/api/v4/live/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ model, lean: !leanRejectedRef.current }),
          cache: "no-store",
        }).then((r) => r.json())) as TokenResponse;
      } catch {
        tok = { available: false, reason: "network", message: "Token request failed" };
      }
      if (gen !== connectGenRef.current || endedRef.current) return;
      if (!tok.available) {
        if (tok.reason === "kill_switch" || tok.reason === "not_configured" || tok.reason === "spend_cap") {
          enterFallback(tok.message);
          return;
        }
        return connectModel(idx + 1, null, openingText ?? kickoff());
      }

      let gotAudio = false;
      const client: GeminiLiveClient = new GeminiLiveClient(tok.model, {
        onAudio: (b64) => {
          if (clientRef.current !== client) return;
          if (!gotAudio) {
            gotAudio = true;
            clearFirstAudio();
          }
          if (stoppedRef.current) return;
          playerRef.current?.enqueueBase64(b64);
        },
        onOutputText: (t) => {
          if (newTurnRef.current) {
            newTurnRef.current = false;
            captionAccRef.current = t;
            setCaption(t);
          } else {
            captionAccRef.current += t;
            setCaption((prev) => prev + t);
          }
        },
        onInputText: (t) => {
          heardRef.current += t;
          setHeard(heardRef.current);
          optsRef.current.onUserSpeech(heardRef.current);
        },
        onInterrupted: () => {
          playerRef.current?.flush();
        },
        onTurnComplete: () => {
          const said = heardRef.current.trim();
          if (said) {
            transcriptRef.current.push({ who: "papa", text: said });
            observeLanguage(detectTurnLanguage(said, langTrackRef.current.current));
          }
          if (captionAccRef.current.trim()) transcriptRef.current.push({ who: "sahara", text: captionAccRef.current.trim() });
          if (transcriptRef.current.length > 80) transcriptRef.current = transcriptRef.current.slice(-80);
          captionAccRef.current = "";
          newTurnRef.current = true;
          heardRef.current = "";
        },
        onToolCalls: (calls) => handleToolCalls(client, calls),
        onResumeHandle: (h) => {
          handleRef.current = h;
        },
        onClose: (_code, _reason, wasReady) => {
          if (clientRef.current !== client || endedRef.current || fallbackRef.current || !wasReady) return;
          clientRef.current = null;
          const now = Date.now();
          resumesRef.current = resumesRef.current.filter((t) => now - t < LIVE_RESUME_WINDOW_MS);
          if (handleRef.current && resumesRef.current.length < LIVE_MAX_RESUMES) {
            resumesRef.current.push(now);
            void connectModel(modelIdxRef.current, handleRef.current, null);
          } else {
            handleRef.current = null;
            void connectModel(modelIdxRef.current + 1, null, RECONNECT_TEXT);
          }
        },
      });

      try {
        await client.connect(tok.token, handle, tok.wsUrl);
      } catch (err) {
        if (gen !== connectGenRef.current) return;
        // A lean setup Gemini refuses closes before setupComplete: retry the same model once with the default setup.
        if (tok.lean && !leanRejectedRef.current && String((err as Error)?.message ?? "").startsWith("live_closed_")) {
          leanRejectedRef.current = true;
          return connectModel(idx, handle, openingText);
        }
        return connectModel(idx + 1, null, openingText ?? (handle ? RECONNECT_TEXT : kickoff()));
      }
      if (gen !== connectGenRef.current || endedRef.current || fallbackRef.current) {
        client.close();
        return;
      }
      clientRef.current = client;
      modelIdxRef.current = idx;
      setStatus("live");
      setMode(tok.model);
      setNotice(null);
      startFrames();

      if (openingText) {
        // First camera frame must precede the first spoken turn so Gemini can actually see Papa ji.
        const frame = captureFrame();
        if (frame) client.sendFrame(frame);
        await new Promise((r) => setTimeout(r, frame ? 700 : 0));
        if (clientRef.current !== client) return;
        client.sendText(stoppedRef.current ? "[STOP] Papa ji is resting. Stay silent until [RESUME]." : openingText);
        if (!stoppedRef.current) {
          clearFirstAudio();
          firstAudioTimerRef.current = setTimeout(() => {
            if (gotAudio || clientRef.current !== client) return;
            clientRef.current = null;
            client.close();
            void connectModel(idx + 1, null, openingText);
          }, LIVE_FIRST_AUDIO_TIMEOUT_MS);
        }
      }
    },
    [captureFrame, enterFallback, handleToolCalls, observeLanguage, startFrames],
  );

  /** Call directly from the Begin tap: audio contexts are created/resumed synchronously first. */
  const start = useCallback(() => {
    endedRef.current = false;
    stoppedRef.current = false;
    fallbackRef.current = false;
    handleRef.current = null;
    resumesRef.current = [];
    historyRef.current = [];
    transcriptRef.current = [];
    captionAccRef.current = "";
    newTurnRef.current = true;
    heardRef.current = "";
    langTrackRef.current = INITIAL_LANGUAGE_TRACK;
    setLangTrack(INITIAL_LANGUAGE_TRACK);
    setCaption("");
    setHeard("");
    setNotice(null);
    setStatus("connecting");
    setMode(null);

    const player = playerRef.current ?? (playerRef.current = new PcmPlayer());
    player.muted = false;
    player.setVolume(volumeRef.current);
    void player.resume();
    const cctx = captureCtxRef.current ?? (captureCtxRef.current = createCaptureContext());
    void cctx.resume().catch(() => undefined);
    if (rafRef.current === null) rafRef.current = requestAnimationFrame(meterLoop);
    if (capTimerRef.current) clearTimeout(capTimerRef.current);
    capTimerRef.current = setTimeout(() => optsRef.current.onEnd("session_cap"), LIVE_SESSION_CAP_MS);

    void (async () => {
      let micOk = true;
      try {
        captureRef.current?.stop();
        captureRef.current = await startPcmCapture(cctx, (b64) => {
          if (micMutedRef.current || stoppedRef.current) return;
          clientRef.current?.sendAudio(b64);
        });
        setMicDenied(false);
      } catch {
        micOk = false;
        setMicDenied(true);
      }
      if (endedRef.current) return;
      if (!micOk) {
        enterFallback("Microphone is off — tap the buttons and Sahara will guide you.");
        return;
      }
      await connectModel(0, null, kickoff());
    })();
  }, [connectModel, enterFallback, meterLoop]);

  /** Stop 9 / ruko / bahut dard: silence Sahara instantly. Returns flush latency in ms. */
  const hardStop = useCallback((): number => {
    stoppedRef.current = true;
    clearFirstAudio();
    const ms = playerRef.current?.flush() ?? 0;
    if (playerRef.current) playerRef.current.muted = true;
    const fa = fallbackAudioRef.current;
    if (fa) {
      fa.pause();
      fa.currentTime = 0;
    }
    clientRef.current?.sendText("[STOP] Papa ji pressed stop or said ruko. He is resting. Stay completely silent until [RESUME].");
    return ms;
  }, []);

  const resume = useCallback(() => {
    if (endedRef.current) return;
    stoppedRef.current = false;
    if (playerRef.current) playerRef.current.muted = false;
    if (fallbackRef.current) void fallbackTurn(RESUME_TEXT);
    else clientRef.current?.sendText(RESUME_TEXT);
  }, [fallbackTurn]);

  /** App events for Gemini, e.g. "[sensor] rep 3/8, cue ok". Not spoken by Papa ji. */
  const sendEvent = useCallback(
    (text: string) => {
      if (endedRef.current || stoppedRef.current) return;
      if (fallbackRef.current) void fallbackTurn(text);
      else clientRef.current?.sendText(text);
    },
    [fallbackTurn],
  );

  /** Language pill: "auto" follows Papa ji turn by turn; a code steers the coach to that language right now. */
  const setLanguageChoice = useCallback(
    (choice: LanguageChoice) => {
      if (choice === languageChoiceRef.current) return;
      languageChoiceRef.current = choice;
      setLanguageChoiceState(choice);
      if (endedRef.current) return;
      const event = languageChoiceEvent(choice, stoppedRef.current);
      if (fallbackRef.current) {
        if (!stoppedRef.current) void fallbackTurn(event);
      } else clientRef.current?.sendText(event);
    },
    [fallbackTurn],
  );

  const end = useCallback(() => {
    endedRef.current = true;
    connectGenRef.current += 1;
    clearFirstAudio();
    stopFrames();
    if (capTimerRef.current) clearTimeout(capTimerRef.current);
    capTimerRef.current = null;
    clientRef.current?.close();
    clientRef.current = null;
    playerRef.current?.flush();
    captureRef.current?.stop();
    captureRef.current = null;
    fallbackAudioRef.current?.pause();
    setStatus("ended");
  }, []);

  const setVolume = useCallback((v: number) => {
    volumeRef.current = v;
    playerRef.current?.setVolume(v);
    if (fallbackAudioRef.current) fallbackAudioRef.current.volume = v;
  }, []);

  const setMicMuted = useCallback((m: boolean) => {
    micMutedRef.current = m;
    captureRef.current?.setMuted(m);
  }, []);

  useEffect(
    () => () => {
      end();
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      playerRef.current?.close();
      playerRef.current = null;
      void captureCtxRef.current?.close().catch(() => undefined);
      captureCtxRef.current = null;
    },
    [end],
  );

  /** Transcript so far (Papa ji + Sahara), for the family WhatsApp summary. */
  const getTranscript = useCallback(() => {
    const out = [...transcriptRef.current];
    if (heardRef.current.trim()) out.push({ who: "papa", text: heardRef.current.trim() });
    if (captionAccRef.current.trim()) out.push({ who: "sahara", text: captionAccRef.current.trim() });
    return out.slice(-40);
  }, []);

  const language: LiveLanguageControls = {
    detectedLanguage: langTrack.current,
    previousLanguage: langTrack.previous,
    languageSwitches: langTrack.switches,
    languageChoice,
    setLanguageChoice,
  };

  return {
    status,
    mode,
    speaking,
    caption,
    heard,
    micDenied,
    notice,
    start,
    hardStop,
    resume,
    sendEvent,
    end,
    setVolume,
    setMicMuted,
    getTranscript,
    ...language,
  };
}
