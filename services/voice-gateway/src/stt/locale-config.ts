import type { Locale } from "@/lib/content/locales";

/** Sarvam Saaras v4 language + mode per call_locale (PLAN §4.2). Odia is od-IN in Sarvam. SARVAM_STT_LANGUAGE=auto overrides per call. */
export type SarvamSttConfig = {
  language_code: string;
  mode: "transcribe" | "translate" | "verbatim" | "translit" | "codemix";
  stream_type: "fast" | "balanced";
};

const TABLE: Record<Locale, SarvamSttConfig> = {
  hi: { language_code: "hi-IN", mode: "transcribe", stream_type: "fast" },
  "hi-Latn": { language_code: "hi-IN", mode: "codemix", stream_type: "fast" },
  "en-IN": { language_code: "en-IN", mode: "transcribe", stream_type: "fast" },
  pa: { language_code: "pa-IN", mode: "transcribe", stream_type: "fast" },
  bn: { language_code: "bn-IN", mode: "transcribe", stream_type: "fast" },
  mr: { language_code: "mr-IN", mode: "transcribe", stream_type: "fast" },
  te: { language_code: "te-IN", mode: "transcribe", stream_type: "fast" },
  ta: { language_code: "ta-IN", mode: "transcribe", stream_type: "fast" },
  gu: { language_code: "gu-IN", mode: "transcribe", stream_type: "fast" },
  kn: { language_code: "kn-IN", mode: "transcribe", stream_type: "fast" },
  ml: { language_code: "ml-IN", mode: "transcribe", stream_type: "fast" },
  or: { language_code: "od-IN", mode: "transcribe", stream_type: "fast" },
  as: { language_code: "as-IN", mode: "transcribe", stream_type: "fast" },
  ur: { language_code: "ur-IN", mode: "transcribe", stream_type: "fast" },
};

export function sarvamSttConfig(locale: Locale): SarvamSttConfig {
  return TABLE[locale] ?? TABLE.hi;
}