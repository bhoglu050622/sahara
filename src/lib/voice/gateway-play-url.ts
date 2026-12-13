import type { Locale } from "@/lib/content/locales";
import { TTS_MAX_CHARS, normalizeTtsText } from "@/lib/tts";

/** Fixed prompts use pre-rendered Bulbul clips; everything else hits /api/tts. */
export function gatewayPlayAudioUrl(
  locale: Locale,
  line: { promptId?: string; text: string },
): string | null {
  const text = normalizeTtsText(line.text);
  if (!text) return null;
  if (line.promptId) return `/clips/${locale}/${line.promptId}.mp3`;
  if (text.length > TTS_MAX_CHARS) return null;
  const lang = locale === "en-IN" ? "en" : "hi";
  return `/api/tts?lang=${lang}&locale=${encodeURIComponent(locale)}&text=${encodeURIComponent(text)}`;
}