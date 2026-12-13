import type { Locale } from "@/lib/content/locales";

/** One script per call locale for Sahara lines mirrored from the gateway. */
export function saharaTranscriptText(locale: Locale, roman: string, alt?: string): string {
  const r = roman.trim();
  const a = alt?.trim();
  if (locale === "hi-Latn" || locale === "en-IN") return r;
  if (locale === "hi") return a || r;
  return a || r;
}