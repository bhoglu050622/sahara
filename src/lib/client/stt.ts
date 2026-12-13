"use client";

/**
 * Speech-to-text for the call, kept separate from speech synthesis.
 *
 * Rules that make Chrome on a Mac actually listen:
 *  - create and start() the recognizer synchronously inside the tap when the user taps "Speak"
 *    (a fresh user gesture is the most reliable way to get the mic);
 *  - never hold a getUserMedia stream open while recognition runs (Chrome on macOS can hand the
 *    recognizer a dead input when another capture of the same mic is live), so releaseMic() first;
 *  - one-shot (continuous = false) with interim results; the caller restarts after onend;
 *  - if the browser rejects hi-IN, retry once in en-IN instead of failing silently;
 *  - every error is reported with its exact Web Speech code so it can be shown on screen.
 */

interface SRAlternative {
  transcript: string;
  confidence: number;
}
interface SRResult {
  isFinal: boolean;
  length: number;
  [index: number]: SRAlternative;
}
interface SREvent {
  resultIndex: number;
  results: { length: number; [index: number]: SRResult };
}
interface SRInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  onstart?: (() => void) | null;
  onaudiostart?: (() => void) | null;
  onsoundstart?: (() => void) | null;
  onspeechstart?: (() => void) | null;
  onnomatch?: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SRConstructor = new () => SRInstance;

export interface SttResult {
  text: string;
  alternatives: string[];
  confidence?: number;
}

export interface SttHandlers {
  onStart?: () => void;
  /** The browser actually opened the microphone. */
  onAudioStart?: () => void;
  /** Some sound (not necessarily speech) reached the recognizer. */
  onSound?: () => void;
  onInterim?: (text: string) => void;
  onFinal: (result: SttResult) => void;
  /** Exact Web Speech error code: no-speech, aborted, audio-capture, network, not-allowed, ... */
  onError?: (code: string, lang: string) => void;
  /** Fired once per recognition run (after a language fallback, only for the last run). */
  onEnd?: (info: { gotFinal: boolean; lang: string }) => void;
  /** Called when hi-IN was rejected and we switched to a fallback language. */
  onLangFallback?: (from: string, to: string) => void;
}

export interface SttSession {
  /** Stop listening and deliver whatever was heard. */
  stop(): void;
  /** Stop immediately and drop the result. */
  abort(): void;
  readonly lang: string;
}

function ctor(): SRConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRConstructor; webkitSpeechRecognition?: SRConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function sttSupported(): boolean {
  return ctor() !== null;
}

/** Which STT implementation the browser exposes (mic-test label). */
export function sttImplementation(): "SpeechRecognition" | "webkitSpeechRecognition" | "none" {
  if (typeof window === "undefined") return "none";
  const w = window as unknown as Record<string, unknown>;
  if (w.SpeechRecognition) return "SpeechRecognition";
  if (w.webkitSpeechRecognition) return "webkitSpeechRecognition";
  return "none";
}

/* ---------- mic stream bookkeeping ---------- */

const openStreams = new Set<MediaStream>();

/** Opens the mic via getUserMedia and remembers the stream so releaseMic() can close it. */
export async function openMic(constraints: MediaStreamConstraints = { audio: true }): Promise<MediaStream> {
  const stream = await navigator.mediaDevices.getUserMedia(constraints);
  openStreams.add(stream);
  return stream;
}

/** Stops every mic stream this page opened, so the speech recognizer gets the mic to itself. */
export function releaseMic(stream?: MediaStream) {
  const list = stream ? [stream] : [...openStreams];
  for (const s of list) {
    s.getTracks().forEach((t) => {
      try {
        t.stop();
      } catch {
        /* ignore */
      }
    });
    openStreams.delete(s);
  }
}

export type MicPermission = "granted" | "denied" | "prompt" | "unknown";

/** Permission state without prompting (Permissions API; Safari/Firefox may not support "microphone"). */
export async function micPermissionState(): Promise<MicPermission> {
  try {
    const p = await navigator.permissions?.query({ name: "microphone" as PermissionName });
    if (!p) return "unknown";
    return p.state as MicPermission;
  } catch {
    return "unknown";
  }
}

/* ---------- recognition ---------- */

const FALLBACK_ERRORS = new Set(["language-not-supported", "bad-grammar"]);

/**
 * Starts one recognition run immediately (call it straight from a click handler for push-to-talk).
 * Releases any open getUserMedia stream first. Returns a handle to stop/abort.
 */
export function startStt(handlers: SttHandlers, lang: string, fallbackLang = "en-IN"): SttSession {
  const Ctor = ctor();
  let currentLang = lang;
  let finished = false;
  let rec: SRInstance | null = null;

  const session: SttSession = {
    stop() {
      try {
        rec?.stop();
      } catch {
        /* ignore */
      }
    },
    abort() {
      finished = true;
      try {
        rec?.abort();
      } catch {
        /* ignore */
      }
    },
    get lang() {
      return currentLang;
    },
  };

  if (!Ctor) {
    queueMicrotask(() => handlers.onError?.("unsupported", lang));
    finished = true;
    return session;
  }

  releaseMic();

  const run = (runLang: string, allowFallback: boolean) => {
    currentLang = runLang;
    const r = new Ctor();
    rec = r;
    r.lang = runLang;
    r.continuous = false;
    r.interimResults = true;
    r.maxAlternatives = 3;
    let gotFinal = false;
    let fellBack = false;
    r.onstart = () => {
      if (!finished) handlers.onStart?.();
    };
    r.onaudiostart = () => {
      if (!finished) handlers.onAudioStart?.();
    };
    r.onsoundstart = () => {
      if (!finished) handlers.onSound?.();
    };
    r.onresult = (e) => {
      if (finished) return;
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) {
          const text = res[0]?.transcript?.trim() ?? "";
          if (!text) continue;
          gotFinal = true;
          const alternatives: string[] = [];
          for (let a = 1; a < res.length; a++) alternatives.push(res[a].transcript);
          handlers.onFinal({ text, alternatives, confidence: res[0].confidence || undefined });
        } else {
          interim += res[0]?.transcript ?? "";
        }
      }
      if (interim && !gotFinal) handlers.onInterim?.(interim);
    };
    r.onerror = (e) => {
      if (finished) return;
      if (allowFallback && FALLBACK_ERRORS.has(e.error) && fallbackLang && fallbackLang !== runLang) {
        fellBack = true;
        handlers.onLangFallback?.(runLang, fallbackLang);
        return;
      }
      handlers.onError?.(e.error, runLang);
    };
    r.onend = () => {
      if (rec !== r) return;
      if (fellBack && !finished) {
        run(fallbackLang, false);
        return;
      }
      if (finished) return;
      finished = true;
      handlers.onEnd?.({ gotFinal, lang: runLang });
    };
    try {
      r.start();
    } catch (err) {
      const name = (err as DOMException)?.name || (err as Error)?.message || "start-failed";
      handlers.onError?.(name === "InvalidStateError" ? "already-started" : name, runLang);
      if (!finished) {
        finished = true;
        handlers.onEnd?.({ gotFinal: false, lang: runLang });
      }
    }
  };

  run(lang, true);
  return session;
}
