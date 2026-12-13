import type { Locale } from "@/lib/content/locales";
import { mulawToPcm16 } from "../audio/mulaw.js";
import { sarvamSttConfig } from "./locale-config.js";
import type { SttAdapter, SttHypothesis } from "./types.js";

const BYTES_PER_FRAME = 160;

export type AzureTranscribeFn = (
  audio: Buffer,
  locale: Locale,
) => Promise<{ text: string; confidence?: number } | null>;

/** Azure F0 STT fallback: REST upload when buffered audio ends (1 concurrent — process-wide lock). */
export class AzureStt implements SttAdapter {
  readonly name = "azure";
  private handler: ((h: SttHypothesis) => void) | null = null;
  private buffer: Uint8Array[] = [];
  private bytesIn = 0;
  private busy = false;
  private readonly locale: Locale;
  private readonly transcribe: AzureTranscribeFn;
  private readonly apiKey: string;

  constructor(locale: Locale, opts: { apiKey?: string; transcribe?: AzureTranscribeFn } = {}) {
    this.locale = locale;
    this.apiKey = opts.apiKey ?? process.env.AZURE_SPEECH_KEY ?? "";
    this.transcribe = opts.transcribe ?? defaultAzureTranscribe;
  }

  reset(): void {
    this.buffer = [];
    this.bytesIn = 0;
  }

  pushAudio(frame: Uint8Array): void {
    this.buffer.push(frame);
    this.bytesIn += frame.length;
    const frames = this.bytesIn / BYTES_PER_FRAME;
    if (frames >= 50 && !this.busy) void this.flush(false);
  }

  private async flush(final: boolean): Promise<void> {
    if (!this.handler || this.busy || this.buffer.length === 0) return;
    if (!this.apiKey) return;
    this.busy = true;
    const pcm = Buffer.concat(this.buffer.map((f) => Buffer.from(f)));
    this.buffer = [];
    try {
      const res = await this.transcribe(pcm, this.locale);
      if (res?.text) {
        this.handler({ text: res.text, isFinal: final, confidence: res.confidence ?? 0.85 });
      }
    } finally {
      this.busy = false;
    }
  }

  onHypothesis(handler: (h: SttHypothesis) => void): void {
    this.handler = handler;
  }

  close(): void {
    void this.flush(true);
    this.handler = null;
  }
}

async function defaultAzureTranscribe(
  mulawPcm: Buffer,
  locale: Locale,
): Promise<{ text: string; confidence?: number } | null> {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION ?? "centralindia";
  if (!key) return null;
  const lang = sarvamSttConfig(locale).language_code;
  const wav = mulawToWav8k(mulawPcm);
  const url = `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${lang}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Ocp-Apim-Subscription-Key": key,
      "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=8000",
    },
    body: new Uint8Array(wav),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    RecognitionStatus?: string;
    DisplayText?: string;
    NBest?: { Display?: string; Confidence?: number }[];
  };
  if (json.RecognitionStatus !== "Success") return null;
  const best = json.NBest?.[0];
  const text = best?.Display ?? json.DisplayText ?? "";
  return text ? { text, confidence: best?.Confidence } : null;
}

function mulawToWav8k(mulaw: Buffer): Buffer {
  const pcm = mulawToPcm16(mulaw);
  const header = Buffer.alloc(44);
  const dataSize = pcm.length * 2;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(8000, 24);
  header.writeUInt32LE(16000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);
  const body = Buffer.alloc(dataSize);
  for (let i = 0; i < pcm.length; i++) body.writeInt16LE(pcm[i]!, i * 2);
  return Buffer.concat([header, body]);
}