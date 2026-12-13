import type { Locale } from "@/lib/content/locales";
import type { SayItem } from "@/v3/contracts";
import { detectLocale, normalizeLocale, type TtsLocale } from "@/v4/live/lang";
import { detectTurnLanguage } from "@/v4/live/language-track";
import { languageMeta, toSarvamCode, ttsToSarvam } from "@/v4/live/languages";
import { SAHARA_LIVE_TOOLS, parseToolCalls, type LiveToolCall } from "@/v4/live/tools";

/** Lowest-latency text brain (measured 13 Dec 2026: ~0.5 s; gemini-3.8-flash was 26-33 s). */
export const PHONE_BRAIN_MODEL = "gemini-3.5-flash-lite";
export const PHONE_BRAIN_FIRST_SENTENCE_MS = 2_500;
export const PHONE_BRAIN_TOTAL_MS = 6_000;

export type PhoneBrainMode = "clips" | "cascade" | "live";

/** SAHARA_PHONE_BRAIN=clips|cascade|live. Default: cascade in live mode, clips otherwise. "live" = cascade until the Live bridge ships. */
export function phoneBrainMode(env: Record<string, string | undefined> = process.env): PhoneBrainMode {
  const v = env.SAHARA_PHONE_BRAIN?.trim().toLowerCase();
  if (v === "clips" || v === "cascade" || v === "live") return v;
  return env.SAHARA_MODE?.trim() === "live" ? "cascade" : "clips";
}

export const PHONE_SYSTEM_PROMPT = [
  "You are Sahara, a warm voice exercise companion on a PHONE CALL (often a keypad phone) with Papa ji: Shyam Sundar Prasad, 72, Indore.",
  "He follows Dr. Neha Mehta's (MPT, Ortho) Week 3 Knee & Mobility plan: gentle seated exercises.",
  "LANGUAGE: every turn you are told the language Papa ji just used (Sarvam code). Reply in exactly that language and code-mix — English (en-IN), Hindi (hi-IN), Tamil (ta-IN), Telugu (te-IN), Kannada (kn-IN), Malayalam (ml-IN), Marathi (mr-IN), Bengali (bn-IN), Gujarati (gu-IN), Punjabi (pa-IN), Odia (od-IN), or Hinglish/Tanglish/Tenglish and similar mixes.",
  "If he switches language mid-call, switch in your very next sentence, even if earlier turns or SCRIPT lines are in another language (translate SCRIPT into his language). Native script for regional languages; it is read aloud by a voice for that language.",
  "STYLE: 1-2 very short spoken sentences (max ~20 words total), warm, respectful (aap/ji), no lists, no emojis, no markdown. It is audio over a phone line.",
  "You will be given SCRIPT lines: the next step the call plan wants. Answer what Papa ji said in one warm phrase, then deliver the SCRIPT step naturally in his language. Never skip a safety instruction. Never invent exercises, counts or numbers that are not in SCRIPT.",
  "SAFETY: you are not a doctor; never diagnose or give medical advice. Pain, dizziness, chest pain or breathlessness: call report_pain and tell him to stop and rest. He can press 9 or say ruko anytime.",
  "TOOLS: report_pain for any discomfort; log_rep when he says he finished a rep; end_session if he wants to stop for today. After a tool call, still speak.",
].join("\n");

/**
 * Script-first reply locale for THIS turn (never call-locked). Romanised Hindi (Sarvam auto often returns en-IN Latin)
 * → Hindi voice; romanized Tamil/Telugu/… cue words → that voice; short ambiguous turns ("ok") keep `previous`.
 */
export function pickReplyLocale(
  text: string,
  sttLanguage?: string | null,
  callLocale: Locale = "hi",
  previous?: TtsLocale | null,
): TtsLocale {
  if (/[^\x00-\x7F]/.test(text)) return detectLocale(text, sttLanguage ?? undefined);
  const latin = detectLocale(text, null);
  if (latin !== "en-IN") return latin; // Hinglish words → Hindi
  const prev = previous ? ttsToSarvam(previous) : null;
  const turn = text.trim() ? detectTurnLanguage(text, prev) : null;
  if (turn && turn !== "en-IN") return languageMeta(turn)?.tts ?? "hi";
  const hinted = normalizeLocale(sttLanguage);
  if (hinted && hinted !== "en-IN") return hinted;
  if (!text.trim()) return previous ?? normalizeLocale(callLocale) ?? "hi";
  return turn ? "en-IN" : (previous ?? "en-IN");
}

/** "Tamil (ta-IN)" for the brain prompt; Urdu/Assamese keep their own name. */
export function replyLanguageLabel(loc: TtsLocale): string {
  if (loc === "ur") return "Urdu (ur-IN)";
  if (loc === "as") return "Assamese (as-IN)";
  const meta = languageMeta(toSarvamCode(loc));
  return meta ? meta.english + " (" + meta.code + ")" : loc;
}

/** Content-pack locale whose Bulbul voice speaks this TtsLocale (as/ur have no Bulbul voice). */
export function ttsLocaleToPackLocale(loc: TtsLocale): Locale {
  if (loc === "ur") return "hi";
  if (loc === "as") return "bn";
  return loc as Locale;
}

const BOUNDARY = /([.!?।॥\n]+["')\]]*)\s*/;

/** Streams text deltas and emits each complete short sentence as soon as it closes. */
export function createSentenceChunker(onSentence: (s: string) => void, minChars = 6) {
  let buf = "";
  return {
    push(delta: string) {
      buf += delta;
      for (;;) {
        const m = BOUNDARY.exec(buf);
        if (!m || m.index === undefined) break;
        const end = m.index + m[0].length;
        const sentence = buf.slice(0, end).trim();
        if (sentence.replace(/[.!?।॥\s"')\]]/g, "").length < minChars && buf.length > end) {
          // too short (e.g. "Ji."), glue to the next sentence
          const next = BOUNDARY.exec(buf.slice(end));
          if (!next) break;
          const end2 = end + (next.index ?? 0) + next[0].length;
          onSentence(buf.slice(0, end2).trim());
          buf = buf.slice(end2);
          continue;
        }
        if (sentence) onSentence(sentence);
        buf = buf.slice(end);
      }
    },
    flush() {
      const rest = buf.trim();
      buf = "";
      if (rest) onSentence(rest);
    },
  };
}

export type BrainTurnInput = {
  utterance: string;
  sttLanguage?: string;
  callLocale: Locale;
  /** Reply locale of the previous turn: keeps short ambiguous turns ("ok", "hmm") in the current language. */
  previousLocale?: TtsLocale | null;
  script: SayItem[];
  history: string[];
};

export type BrainTurnResult = {
  ok: boolean;
  reason?: "no_key" | "timeout" | "http" | "empty" | "aborted";
  sentences: string[];
  toolCalls: LiveToolCall[];
  locale: TtsLocale;
  firstSentenceMs: number | null;
};

export type GeminiBrainDeps = {
  apiKey?: string;
  fetch?: typeof fetch;
  now?: () => number;
  firstSentenceMs?: number;
  totalMs?: number;
};

/** Parse one SSE "data:" JSON chunk from streamGenerateContent into text deltas + function calls. */
export function parseStreamChunk(json: string): { text: string; calls: unknown[] } {
  try {
    const obj = JSON.parse(json) as { candidates?: { content?: { parts?: { text?: string; functionCall?: unknown }[] } }[] };
    let text = "";
    const calls: unknown[] = [];
    for (const p of obj.candidates?.[0]?.content?.parts ?? []) {
      if (typeof p.text === "string") text += p.text;
      if (p.functionCall) calls.push(p.functionCall);
    }
    return { text, calls };
  } catch {
    return { text: "", calls: [] };
  }
}

/**
 * Streaming Gemini Flash-Lite phone brain. onSentence fires per sentence as it streams so TTS can start
 * on sentence one. If no sentence arrives within firstSentenceMs the turn aborts and the caller plays clips.
 */
export class GeminiBrain {
  private readonly apiKey: string;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  private readonly firstMs: number;
  private readonly totalMs: number;

  constructor(deps: GeminiBrainDeps = {}) {
    this.apiKey = deps.apiKey ?? process.env.GEMINI_API_KEY?.trim() ?? "";
    this.fetchImpl = deps.fetch ?? fetch;
    this.now = deps.now ?? Date.now;
    this.firstMs = deps.firstSentenceMs ?? PHONE_BRAIN_FIRST_SENTENCE_MS;
    this.totalMs = deps.totalMs ?? PHONE_BRAIN_TOTAL_MS;
  }

  get configured(): boolean {
    return this.apiKey.length > 0;
  }

  async respond(
    input: BrainTurnInput,
    onSentence: (sentence: string, locale: TtsLocale) => void,
    signal?: AbortSignal,
  ): Promise<BrainTurnResult> {
    const locale = pickReplyLocale(input.utterance, input.sttLanguage, input.callLocale, input.previousLocale);
    const result: BrainTurnResult = { ok: false, sentences: [], toolCalls: [], locale, firstSentenceMs: null };
    if (!this.apiKey) return { ...result, reason: "no_key" };

    const started = this.now();
    const ctrl = new AbortController();
    const onAbort = () => ctrl.abort();
    signal?.addEventListener("abort", onAbort);
    let firstTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => ctrl.abort(), this.firstMs);
    const totalTimer = setTimeout(() => ctrl.abort(), this.totalMs);
    const emit = (s: string) => {
      if (ctrl.signal.aborted) return;
      if (firstTimer) {
        clearTimeout(firstTimer);
        firstTimer = null;
        result.firstSentenceMs = this.now() - started;
      }
      result.sentences.push(s);
      onSentence(s, locale);
    };
    const chunker = createSentenceChunker(emit);

    const prompt = [
      input.history.length ? "Recent turns:\n" + input.history.slice(-6).join("\n") : "",
      "Papa ji just said: \"" + input.utterance.slice(0, 400) + "\"",
      "Detected language of this turn: " + replyLanguageLabel(locale) + ". Reply only in that language.",
      input.script.length ? "SCRIPT (deliver this next step naturally):\n" + input.script.map((s) => "- " + s.text).join("\n") : "SCRIPT: (none — just respond warmly)",
    ].filter(Boolean).join("\n");

    try {
      const res = await this.fetchImpl(
        "https://generativelanguage.googleapis.com/v1beta/models/" + PHONE_BRAIN_MODEL + ":streamGenerateContent?alt=sse",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": this.apiKey },
          signal: ctrl.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: PHONE_SYSTEM_PROMPT }] },
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            tools: SAHARA_LIVE_TOOLS,
            generationConfig: { temperature: 0.5, maxOutputTokens: 120, thinkingConfig: { thinkingLevel: "minimal" } },
          }),
        },
      );
      if (!res.ok || !res.body) return { ...result, reason: "http" };
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let pending = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        pending += dec.decode(value, { stream: true });
        const lines = pending.split(/\r?\n/);
        pending = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const { text, calls } = parseStreamChunk(line.slice(5).trim());
          if (calls.length) result.toolCalls.push(...parseToolCalls(calls));
          if (text) chunker.push(text);
        }
      }
      if (pending.startsWith("data:")) {
        const { text, calls } = parseStreamChunk(pending.slice(5).trim());
        if (calls.length) result.toolCalls.push(...parseToolCalls(calls));
        if (text) chunker.push(text);
      }
      chunker.flush();
      if (!result.sentences.length && !result.toolCalls.length) return { ...result, reason: "empty" };
      return { ...result, ok: result.sentences.length > 0 };
    } catch {
      return { ...result, reason: signal?.aborted ? "aborted" : "timeout" };
    } finally {
      if (firstTimer) clearTimeout(firstTimer);
      clearTimeout(totalTimer);
      signal?.removeEventListener("abort", onAbort);
    }
  }
}

/** Prompts that must always play verbatim (safety, consent, disclosure, stop, red flag, pain scale). */
const DETERMINISTIC_PROMPT = /^(v3\.(stop|in30|redflag|consent|calm|pain\.|done|tomorrow|rest)|alert\.|consent\.|disclosure\.|gentle\.user_stop|keypad\.)/;

export function isDeterministicTurn(out: { say: SayItem[]; hangup: boolean; expect: string; next: { phase: string } }): boolean {
  if (out.hangup) return true;
  if (["stopped", "calm_check", "red_flag", "ended", "rest", "no_answer"].includes(out.next.phase)) return true;
  if (out.expect === "pain_1_5" || out.expect === "digits_3") return true;
  return out.say.some((s) => DETERMINISTIC_PROMPT.test(s.promptId));
}
