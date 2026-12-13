import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { TTS_RATE, TTS_VOICES, type TtsLang } from "@/lib/tts";
import type { Locale } from "@/lib/content/locales";
import { resolveSarvamKey, synthesizeBulbulMp3 } from "@/lib/server/bulbul-tts";
import { PROVIDER_TIMEOUT_VOICE_MS } from "@/v4/server/fetch-with-timeout";

/** Synthesises one line with a free Microsoft neural voice. Throws if the service can't be reached. */
export async function synthesizeMsedge(
  text: string,
  lang: TtsLang,
  timeoutMs = PROVIDER_TIMEOUT_VOICE_MS,
): Promise<Buffer> {
  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(TTS_VOICES[lang], OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(text, { rate: TTS_RATE });
    const chunks: Buffer[] = [];
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("tts timeout")), timeoutMs);
      audioStream.on("data", (c: Buffer) => chunks.push(c));
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      audioStream.on("end", done);
      audioStream.on("close", done);
      audioStream.on("error", (e: Error) => {
        clearTimeout(timer);
        reject(e);
      });
    });
    const audio = Buffer.concat(chunks);
    if (audio.length < 500) throw new Error("tts returned no audio");
    return audio;
  } finally {
    try {
      tts.close();
    } catch {
      /* ignore */
    }
  }
}

/** Bulbul when a Sarvam key is set (env or /admin vault); otherwise msedge-only. */
export async function synthesize(text: string, lang: TtsLang, locale: Locale = lang === "en" ? "en-IN" : "hi"): Promise<Buffer> {
  if (await resolveSarvamKey()) {
    try {
      return await synthesizeBulbulMp3(locale, text);
    } catch {
      /* fall through to msedge */
    }
  }
  return synthesizeMsedge(text, lang);
}
