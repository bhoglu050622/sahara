"use client";

import { LIVE_INPUT_RATE } from "./config";

export type PcmCapture = { stop: () => void; setMuted: (m: boolean) => void; context: AudioContext };

export function int16ToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

/**
 * Create the capture AudioContext synchronously inside the user's tap (autoplay policy),
 * then attach the mic. Echo cancellation keeps Sahara's own voice out of Gemini's ears.
 */
export function createCaptureContext(): AudioContext {
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  try {
    return new Ctor({ sampleRate: LIVE_INPUT_RATE, latencyHint: "interactive" });
  } catch {
    return new Ctor({ latencyHint: "interactive" });
  }
}

export async function startPcmCapture(ctx: AudioContext, onChunk: (base64Pcm16: string) => void): Promise<PcmCapture> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
  });
  await ctx.audioWorklet.addModule("/worklets/pcm-capture.js");
  const src = ctx.createMediaStreamSource(stream);
  const node = new AudioWorkletNode(ctx, "sahara-pcm-capture");
  let muted = false;
  node.port.onmessage = (e: MessageEvent<ArrayBuffer>) => {
    if (!muted) onChunk(int16ToBase64(e.data));
  };
  src.connect(node);
  return {
    context: ctx,
    setMuted: (m) => {
      muted = m;
    },
    stop: () => {
      try {
        node.port.onmessage = null;
        src.disconnect();
        node.disconnect();
      } catch {
        /* already torn down */
      }
      stream.getTracks().forEach((t) => t.stop());
    },
  };
}
