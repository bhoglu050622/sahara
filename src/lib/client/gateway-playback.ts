import type { Locale } from "@/lib/content/locales";
import { gatewayPlayAudioUrl } from "@/lib/voice/gateway-play-url";
import type { SaharaVoice } from "@/lib/client/voice";

export type GatewayPlayLine = { promptId?: string; text: string; alt?: string };

/** Serialises gateway `play` events through the shared Sahara voice element. */
export class GatewayPlaybackQueue {
  private chain: Promise<void> = Promise.resolve();
  /** Bumped only by halt/cancel: every line queued before that is dropped, none after. */
  private generation = 0;

  constructor(
    private readonly voice: SaharaVoice,
    private readonly locale: () => Locale,
    private readonly onSpeaking?: (on: boolean) => void,
    private readonly onPlaybackStart?: () => void,
  ) {}

  enqueue(line: GatewayPlayLine): void {
    const gen = this.generation;
    this.chain = this.chain.then(async () => {
      if (gen !== this.generation) return;
      const url = gatewayPlayAudioUrl(this.locale(), line);
      if (!url) return;
      this.onSpeaking?.(true);
      this.voice.onPlaybackStart = () => this.onPlaybackStart?.();
      await this.voice.playUrl(url);
      this.onSpeaking?.(false);
    });
  }

  halt(nowMs: () => number, startedAtMs: number): boolean {
    const elapsed = nowMs() - startedAtMs;
    this.generation++;
    this.voice.cancel();
    this.onSpeaking?.(false);
    return elapsed <= 300;
  }

  cancel(): void {
    this.generation++;
    this.voice.cancel();
    this.onSpeaking?.(false);
    this.chain = Promise.resolve();
  }
}