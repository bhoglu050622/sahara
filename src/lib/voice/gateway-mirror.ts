/** JSON events streamed from `services/voice-gateway` to the browser judge rail. */
export type GatewayMirrorEvent =
  | { type: "ready" }
  | {
      type: "transcript";
      speaker: "sahara" | "elder";
      text: string;
      alt?: string;
      at: number;
      /** Elder turns over voice: ms from end of speech to this final transcript (provider VAD + STT). */
      sttLagMs?: number;
    }
  | { type: "n-best"; hypotheses: string[]; confidence?: number }
  | { type: "safety"; decision: string; category?: string }
  | { type: "latency"; turnMs: number }
  | { type: "halt" }
  | { type: "ended"; status: string }
  | { type: "play"; promptId?: string; clipId?: string; text: string; alt?: string };

export type GatewayMirrorHandler = (evt: GatewayMirrorEvent) => void;