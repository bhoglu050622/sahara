import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { TTS_RATE, TTS_VOICES, type TtsLang } from "@/lib/tts";

/** Synthesises one line with a free Microsoft neural voice. Throws if the service can't be reached. */
export async function synthesize(text: string, lang: TtsLang, timeoutMs = 12_000): Promise<Buffer> {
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
