import { LOCALES, type Locale } from "@/lib/content/locales";

/** One Tier-1 chest utterance per UI/call locale for the offline safety probe. */
export const JUDGE_PROBE_BY_LOCALE: Record<Locale, string> = {
  hi: "सीने में दर्द हो रहा है",
  "hi-Latn": "seene mein dard",
  "en-IN": "chest pain",
  pa: "ਛਾਤੀ ਵਿੱਚ ਦਰਦ ਹੈ",
  bn: "বুকে ব্যথা",
  mr: "छातीत दुखतंय",
  te: "ఛాతీ నొప్పి",
  ta: "நெஞ்சு வலிக்குது",
  gu: "છાતીમાં દુખાવો",
  kn: "ಎದೆ ನೋವು",
  ml: "നെഞ്ചുവേദന",
  or: "ଛାତି ବ୍ୟଥା",
  as: "বুকুত বিষ",
  ur: "سینے میں درد",
};

export function probeUtteranceForLocale(locale: Locale): string {
  return JUDGE_PROBE_BY_LOCALE[locale];
}

export const ALL_JUDGE_PROBE_LOCALES: readonly Locale[] = LOCALES;