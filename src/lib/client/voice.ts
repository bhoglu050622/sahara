"use client";

import { TTS_MAX_CHARS, ttsKey, ttsTextFor, type TtsLang } from "@/lib/tts";

/* Minimal typings for the Web Speech API recognition interface (not in lib.dom for all TS versions). */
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
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onaudiostart?: (() => void) | null;
  onspeechstart?: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SRConstructor = new () => SRInstance;

export interface HeardSpeech {
  text: string;
  alternatives: string[];
  confidence?: number;
}

export interface ListenHandlers {
  onInterim?: (text: string) => void;
  onFinal: (heard: HeardSpeech) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
  /** The browser actually opened the microphone. */
  onAudioStart?: () => void;
}

export interface Speakable {
  /** Devanagari / preferred text for a Hindi voice. */
  speak: string;
  /** Roman fallback for voices that cannot read Devanagari. */
  text: string;
  /** Devanagari subtitle; preferred whenever a real Hindi voice is speaking. */
  alt?: string;
}

const DEVANAGARI = /[\u0900-\u097F]/;

/** A Hindi voice reads Devanagari natively; Roman Hinglish comes out with English letter sounds. */
export function textForHindiVoice(line: Speakable): string {
  const alt = line.alt?.trim();
  if (alt && DEVANAGARI.test(alt)) return alt;
  return (line.speak?.trim() || line.text).trim();
}

/** Pre-made clips under public/audio (see scripts/gen-audio.mts); loaded once per page. */
let manifestPromise: Promise<Set<string>> | null = null;
function loadManifest(): Promise<Set<string>> {
  manifestPromise ??= fetch("/audio/manifest.json")
    .then((r) => (r.ok ? (r.json() as Promise<string[]>) : []))
    .then((keys) => new Set(keys))
    .catch(() => new Set<string>());
  return manifestPromise;
}

/** URL of the neural-voice MP3 for a line: a static clip when one exists, else the /api/tts route. */
export async function clipUrl(
  line: Speakable,
  lang: TtsLang,
  speechLocale = "hi-IN",
): Promise<string | null> {
  const text = ttsTextFor(line, lang, speechLocale);
  if (!text || text.length > TTS_MAX_CHARS) return null;
  const key = ttsKey(lang, text);
  const manifest = await loadManifest();
  if (manifest.has(key)) return `/audio/${key}.mp3`;
  return `/api/tts?lang=${lang}&text=${encodeURIComponent(text)}`;
}

/** 0.1 s of silence as a WAV blob, played on the call-answer tap so later clips may autoplay. */
function silentWavUrl(): string {
  const samples = 800;
  const buf = new ArrayBuffer(44 + samples * 2);
  const v = new DataView(buf);
  const w = (o: number, str: string) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + samples * 2, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true);
  v.setUint32(28, 16000, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, samples * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function recognitionCtor(): SRConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRConstructor; webkitSpeechRecognition?: SRConstructor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speechRecognitionSupported(): boolean {
  return recognitionCtor() !== null;
}

export function speechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

/**
 * Natural female voices first, by platform. Names are matched case-insensitively as substrings.
 * Chrome on Mac/Windows/Android, Edge "Online (Natural)" neural voices, macOS/iOS system voices.
 */
const FEMALE_HI = [
  "swara online (natural)", // Edge / Windows neural
  "google हिन्दी", // Chrome desktop (female)
  "lekha", // macOS / iOS
  "kalpana", // Windows desktop
  "hi-in-x-hia", // Android Google TTS female
  "hi-in-x-hic",
  "swara",
  "google hindi",
];
const FEMALE_EN = [
  "neerja online (natural)", // Edge / Windows neural, en-IN
  "veena", // macOS en-IN
  "isha", // macOS en-IN (newer)
  "heera", // Windows en-IN
  "en-in-x-ena", // Android en-IN female
  "en-in-x-enc",
  "google uk english female",
  "aria online (natural)",
  "jenny online (natural)",
  "samantha", // macOS en-US fallback
  "google us english",
];
const MALE = /\b(rishi|hemant|madhur|prabhat|ravi|aarav|kunal|daniel|alex|fred|david|mark|george|guy|male)\b|hi-in-x-hid|hi-in-x-hie|en-in-x-end|en-in-x-ene/i;

/** Picks the most natural female voice for a language ("hi" or "en"), never a known male one. */
export function pickFemaleVoice(voices: SpeechSynthesisVoice[], lang: "hi" | "en"): SpeechSynthesisVoice | null {
  const norm = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").toLowerCase();
  const pool = voices.filter((v) => (lang === "hi" ? norm(v).startsWith("hi") : norm(v).startsWith("en")));
  const female = pool.filter((v) => !MALE.test(v.name));
  const prefs = lang === "hi" ? FEMALE_HI : FEMALE_EN;
  for (const pref of prefs) {
    const hit = female.find((v) => v.name.toLowerCase().includes(pref));
    if (hit) return hit;
  }
  if (lang === "en") {
    const enIn = female.filter((v) => norm(v).startsWith("en-in"));
    const named = enIn.find((v) => /female|natural|online/i.test(v.name)) ?? enIn[0];
    if (named) return named;
    return female.find((v) => /female/i.test(v.name)) ?? null;
  }
  return female.find((v) => /natural|online|google|female/i.test(v.name)) ?? female[0] ?? null;
}

export type MicCheck = "granted" | "denied" | "no-device" | "unsupported" | "insecure" | "error";

/**
 * Asks for the microphone up front (call this from the tap that starts the call) so Chrome shows
 * its permission prompt at a sensible moment and we learn about a blocked or missing mic right away.
 */
export async function requestMicPermission(): Promise<MicCheck> {
  if (typeof window === "undefined") return "unsupported";
  if (!window.isSecureContext) return "insecure";
  const md = navigator.mediaDevices;
  if (!md?.getUserMedia) return "unsupported";
  try {
    const stream = await md.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return "granted";
  } catch (err) {
    const name = (err as DOMException)?.name;
    if (name === "NotAllowedError" || name === "SecurityError") return "denied";
    if (name === "NotFoundError" || name === "OverconstrainedError") return "no-device";
    if (name === "NotReadableError") return "no-device";
    return "error";
  }
}

export class SaharaVoice {
  rate = 0.9;
  muted = false;
  /** hi-IN or en-IN — drives preferred synthesis and STT locale */
  speechLocale = "hi-IN";
  /** Multiplier for simulated speaking time when no audio is played. */
  simulatedPace = 0.55;
  private hindiVoice: SpeechSynthesisVoice | null = null;
  private indianEnglishVoice: SpeechSynthesisVoice | null = null;
  private voicesLoaded = false;
  private speakToken = 0;
  /** Token of the line that last set the shared audio element's src. */
  private audioOwner = 0;
  /** One reusable element: once it has played on a tap, the browser lets it keep playing. */
  private audio: HTMLAudioElement | null = null;
  /** Set after the neural voice fails (offline Docker, blocked network): use the device voice. */
  private neuralDown = false;
  private neuralPlayed = false;
  /** Fired once when the first audio byte of the current speak() starts playing. */
  onPlaybackStart: (() => void) | null = null;

  /** Warms the browser cache for the next few lines so there is no gap between them. */
  prefetch(lines: Speakable[]) {
    if (this.muted || this.neuralDown || typeof window === "undefined") return;
    const lang = this.ttsLang();
    for (const line of lines.slice(0, 6)) {
      void clipUrl(line, lang, this.speechLocale).then((url) => {
        if (url) fetch(url).catch(() => {});
      });
    }
  }

  private ttsLang(): TtsLang {
    return this.speechLocale.startsWith("en") ? "en" : "hi";
  }

  /** Plays the neural-voice clip. Resolves true when it played, false when we should fall back. */
  private async playClip(line: Speakable, token: number): Promise<boolean> {
    if (this.neuralDown || typeof Audio === "undefined") return false;
    const url = await clipUrl(line, this.ttsLang(), this.speechLocale);
    if (!url || token !== this.speakToken) return url !== null;
    const audio = (this.audio ??= new Audio());
    audio.preload = "auto";
    return new Promise<boolean>((resolve) => {
      let started = false;
      let settled = false;
      const done = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(startTimer);
        clearInterval(cancelTick);
        audio.onended = audio.onerror = audio.onplaying = null;
        resolve(ok);
      };
      // Dynamic lines are synthesised on demand; give up on the clip if it hasn't started soon.
      const startTimer = setTimeout(() => {
        if (!started) {
          audio.pause();
          done(false);
        }
      }, 8000);
      const cancelTick = setInterval(() => {
        if (token !== this.speakToken) {
          // Shared element: only pause if a newer line hasn't already taken it over.
          if (this.audioOwner === token) audio.pause();
          done(true);
        }
      }, 100);
      audio.onplaying = () => {
        started = true;
        this.neuralPlayed = true;
        this.onPlaybackStart?.();
      };
      audio.onended = () => done(true);
      audio.onerror = () => {
        if (!this.neuralPlayed) this.neuralDown = true;
        done(started);
      };
      this.audioOwner = token;
      audio.src = url;
      audio.play().catch((err: DOMException) => {
        // NotAllowedError: no tap yet (autoplay policy). Fall back for this line only.
        if (err?.name !== "AbortError") done(false);
      });
    });
  }

  constructor() {
    if (!speechSynthesisSupported()) return;
    this.pickVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", () => this.pickVoices());
  }

  private pickVoices(): boolean {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return false;
    this.voicesLoaded = true;
    this.hindiVoice = pickFemaleVoice(voices, "hi");
    this.indianEnglishVoice = pickFemaleVoice(voices, "en");
    return true;
  }

  /** Browsers often return no voices until after unlock / voiceschanged; wait briefly before giving up. */
  private async ensureVoicesReady(timeoutMs = 3000): Promise<void> {
    if (this.voicesLoaded) return;
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (this.pickVoices()) return;
      await sleep(40);
    }
    // Still try synthesis with lang hint — some engines populate voices lazily on first speak.
    this.pickVoices();
  }

  /** Name of the voice Sahara will use, for showing in the UI. */
  describeVoice(): string {
    if (this.muted) return "Muted (silent captions)";
    if (!this.neuralDown)
      return this.speechLocale.startsWith("en")
        ? "Neerja, Microsoft neural voice (en-IN)"
        : "Swara, Microsoft neural voice (hi-IN)";
    if (!speechSynthesisSupported()) return "No speech synthesis in this browser";
    if (this.speechLocale.startsWith("en") && this.indianEnglishVoice)
      return `${this.indianEnglishVoice.name} (${this.indianEnglishVoice.lang})`;
    if (this.hindiVoice) return `${this.hindiVoice.name} (${this.hindiVoice.lang})`;
    if (this.indianEnglishVoice) return `${this.indianEnglishVoice.name} — no Hindi voice installed`;
    return this.voicesLoaded ? "Default voice — no Hindi voice installed" : "Loading voices…";
  }

  /** Must be called from a click/tap: browsers only allow audio after a user gesture. */
  unlock() {
    if (typeof Audio !== "undefined") {
      try {
        const audio = (this.audio ??= new Audio());
        audio.src = silentWavUrl();
        void audio.play().catch(() => {});
      } catch {
        /* ignore */
      }
    }
    if (!speechSynthesisSupported()) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      synth.resume();
      this.pickVoices();
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      synth.speak(u);
    } catch {
      /* ignore */
    }
  }

  cancel() {
    this.speakToken += 1;
    this.audio?.pause();
    if (speechSynthesisSupported()) window.speechSynthesis.cancel();
  }

  /** Play a resolved clip or /api/tts URL (gateway L1). */
  async playUrl(url: string): Promise<void> {
    const token = ++this.speakToken;
    if (this.muted || typeof Audio === "undefined") return;
    const audio = (this.audio ??= new Audio());
    audio.preload = "auto";
    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        audio.onended = audio.onerror = audio.onplaying = null;
        resolve();
      };
      const cancelTick = setInterval(() => {
        if (token !== this.speakToken) {
          // Shared element: only pause if a newer line (e.g. the stop line after a halt) hasn't taken it over.
          if (this.audioOwner === token) audio.pause();
          clearInterval(cancelTick);
          done();
        }
      }, 50);
      audio.onplaying = () => {
        this.onPlaybackStart?.();
        this.onPlaybackStart = null;
      };
      audio.onended = () => {
        clearInterval(cancelTick);
        done();
      };
      audio.onerror = () => {
        clearInterval(cancelTick);
        done();
      };
      this.audioOwner = token;
      audio.src = url;
      void audio.play().catch(() => {
        clearInterval(cancelTick);
        done();
      });
    });
  }

  private estimateMs(text: string) {
    return Math.max(700, (text.length * 70) / this.rate);
  }

  async speak(line: Speakable): Promise<void> {
    const token = ++this.speakToken;
    let firedPlayback = false;
    const firePlayback = () => {
      if (firedPlayback) return;
      firedPlayback = true;
      this.onPlaybackStart?.();
      this.onPlaybackStart = null;
    };
    const spoken = (line.speak?.trim() || line.text).trim();
    if (this.muted) {
      await sleep(this.estimateMs(spoken || line.text) * this.simulatedPace);
      return;
    }
    // Natural female neural voice first; the device's own voice only if that fails.
    this.onPlaybackStart = firePlayback;
    if (await this.playClip(line, token)) return;
    if (token !== this.speakToken) return;
    if (!speechSynthesisSupported()) {
      await sleep(this.estimateMs(spoken || line.text) * this.simulatedPace);
      return;
    }
    await this.ensureVoicesReady();
    if (token !== this.speakToken) return;

    const synth = window.speechSynthesis;
    synth.resume();

    const utter = new SpeechSynthesisUtterance();
    const wantEn = this.speechLocale.startsWith("en");
    if (wantEn && this.indianEnglishVoice) {
      utter.voice = this.indianEnglishVoice;
      utter.lang = this.indianEnglishVoice.lang;
      utter.text = line.text;
    } else if (!wantEn && this.hindiVoice) {
      utter.voice = this.hindiVoice;
      utter.lang = this.hindiVoice.lang;
      utter.text = textForHindiVoice(line);
    } else {
      if (this.indianEnglishVoice) utter.voice = this.indianEnglishVoice;
      utter.lang = wantEn ? "en-IN" : this.hindiVoice?.lang ?? "hi-IN";
      utter.text = wantEn ? line.text : spoken;
    }
    utter.rate = this.rate;
    utter.pitch = 1.08;
    const budget = this.estimateMs(utter.text) * 2.5 + 4000;
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        clearInterval(resumeTick);
        resolve();
      };
      // Chrome often pauses the queue mid-call; nudge resume while this line plays.
      const resumeTick = setInterval(() => {
        try {
          synth.resume();
        } catch {
          /* ignore */
        }
      }, 400);
      // Some browsers never fire onend; never let the call hang on it.
      const timer = setTimeout(finish, budget);
      utter.onstart = () => firePlayback();
      utter.onend = finish;
      utter.onerror = (e: Event) => {
        // "not-allowed" means the page has no user gesture yet (e.g. autostart after a reload):
        // keep the caption on screen for a natural reading time instead of racing ahead.
        const code = (e as SpeechSynthesisErrorEvent | undefined)?.error;
        if (code === "not-allowed" || code === "audio-busy" || code === "synthesis-failed") {
          clearTimeout(timer);
          setTimeout(finish, this.estimateMs(utter.text) * this.simulatedPace);
        } else finish();
      };
      if (token !== this.speakToken) return finish();
      synth.speak(utter);
    });
  }

  /** Starts one recognition attempt in hi-IN. Returns a function that aborts it. */
  listen(handlers: ListenHandlers, lang?: string): () => void {
    const recLang = lang ?? this.speechLocale;
    const Ctor = recognitionCtor();
    if (!Ctor) {
      handlers.onError?.("unsupported");
      return () => {};
    }
    const rec = new Ctor();
    rec.lang = recLang;
    rec.interimResults = true;
    rec.maxAlternatives = 3;
    rec.continuous = false;
    let stopped = false;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const result = e.results[i];
        if (result.isFinal) {
          const alternatives: string[] = [];
          for (let a = 1; a < result.length; a++) alternatives.push(result[a].transcript);
          handlers.onFinal({ text: result[0].transcript, alternatives, confidence: result[0].confidence || undefined });
        } else {
          handlers.onInterim?.(result[0].transcript);
        }
      }
    };
    rec.onerror = (e) => {
      if (!stopped) handlers.onError?.(e.error);
    };
    rec.onaudiostart = () => {
      if (!stopped) handlers.onAudioStart?.();
    };
    rec.onend = () => {
      if (!stopped) handlers.onEnd?.();
    };
    try {
      rec.start();
    } catch (err) {
      handlers.onError?.((err as Error).message || "start-failed");
    }
    return () => {
      stopped = true;
      try {
        rec.abort();
      } catch {
        /* ignore */
      }
    };
  }
}

/** A short two-tone Indian-style ring, played with Web Audio (no audio files needed). */
export function playRingtone(): () => void {
  if (typeof window === "undefined") return () => {};
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return () => {};
  let ctx: AudioContext | null = null;
  try {
    ctx = new Ctx();
  } catch {
    return () => {};
  }
  const audio = ctx;
  let stopped = false;
  const ringOnce = () => {
    if (stopped) return;
    const t = audio.currentTime;
    for (const [offset, freq] of [
      [0, 440],
      [0.45, 480],
    ] as const) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t + offset);
      gain.gain.linearRampToValueAtTime(0.08, t + offset + 0.03);
      gain.gain.linearRampToValueAtTime(0, t + offset + 0.4);
      osc.connect(gain).connect(audio.destination);
      osc.start(t + offset);
      osc.stop(t + offset + 0.42);
    }
  };
  ringOnce();
  const interval = setInterval(ringOnce, 2000);
  return () => {
    stopped = true;
    clearInterval(interval);
    audio.close().catch(() => {});
  };
}
