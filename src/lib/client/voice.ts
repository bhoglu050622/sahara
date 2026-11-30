"use client";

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

export class SaharaVoice {
  rate = 0.85;
  muted = false;
  /** hi-IN or en-IN — drives preferred synthesis and STT locale */
  speechLocale: "hi-IN" | "en-IN" = "hi-IN";
  /** Multiplier for simulated speaking time when no audio is played. */
  simulatedPace = 0.55;
  private hindiVoice: SpeechSynthesisVoice | null = null;
  private indianEnglishVoice: SpeechSynthesisVoice | null = null;
  private voicesLoaded = false;
  private speakToken = 0;

  constructor() {
    if (!speechSynthesisSupported()) return;
    this.pickVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", () => this.pickVoices());
  }

  private pickVoices(): boolean {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return false;
    this.voicesLoaded = true;
    const byLang = (prefix: string) => voices.filter((v) => v.lang.replace("_", "-").toLowerCase().startsWith(prefix));
    const hindi = byLang("hi");
    this.hindiVoice =
      hindi.find((v) => /google/i.test(v.name)) ?? hindi.find((v) => /swara|kalpana|female/i.test(v.name)) ?? hindi[0] ?? null;
    const enIn = byLang("en-in");
    this.indianEnglishVoice = enIn.find((v) => /female|google/i.test(v.name)) ?? enIn[0] ?? null;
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
    if (!speechSynthesisSupported()) return "No speech synthesis in this browser";
    if (this.hindiVoice) return `${this.hindiVoice.name} (${this.hindiVoice.lang})`;
    if (this.indianEnglishVoice) return `${this.indianEnglishVoice.name} — no Hindi voice installed`;
    return this.voicesLoaded ? "Default voice — no Hindi voice installed" : "Loading voices…";
  }

  /** Must be called from a click/tap: browsers only allow audio after a user gesture. */
  unlock() {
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
    if (speechSynthesisSupported()) window.speechSynthesis.cancel();
  }

  private estimateMs(text: string) {
    return Math.max(700, (text.length * 70) / this.rate);
  }

  async speak(line: Speakable): Promise<void> {
    const token = ++this.speakToken;
    const spoken = (line.speak?.trim() || line.text).trim();
    if (!speechSynthesisSupported() || this.muted) {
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
    utter.pitch = 1.05;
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
