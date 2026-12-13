"use client";

import { LIVE_OUTPUT_RATE } from "./config";

/** Gapless 24 kHz PCM16 playback queue with an instant flush (barge-in / Stop 9) and an RMS meter. */
export class PcmPlayer {
  readonly ctx: AudioContext;
  private gain: GainNode;
  private analyser: AnalyserNode;
  private sources = new Set<AudioBufferSourceNode>();
  private nextTime = 0;
  private meter = new Float32Array(512);
  muted = false;

  constructor() {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctor({ latencyHint: "interactive" });
    this.gain = this.ctx.createGain();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.gain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  resume(): Promise<void> {
    return this.ctx.state === "suspended" ? this.ctx.resume() : Promise.resolve();
  }

  setVolume(v: number) {
    this.gain.gain.value = Math.max(0, Math.min(1, v));
  }

  enqueueBase64(b64: string, rate = LIVE_OUTPUT_RATE) {
    if (this.muted) return;
    const bin = atob(b64);
    const n = bin.length >> 1;
    if (!n) return;
    const buf = this.ctx.createBuffer(1, n, rate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const lo = bin.charCodeAt(i * 2);
      const hi = bin.charCodeAt(i * 2 + 1);
      let v = (hi << 8) | lo;
      if (v >= 0x8000) v -= 0x10000;
      ch[i] = v / 0x8000;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.gain);
    const start = Math.max(this.ctx.currentTime + 0.02, this.nextTime);
    src.start(start);
    this.nextTime = start + buf.duration;
    this.sources.add(src);
    src.onended = () => this.sources.delete(src);
  }

  /** Stops everything queued right now. Returns elapsed ms (target < 50 ms). */
  flush(): number {
    const t0 = performance.now();
    for (const s of this.sources) {
      try {
        s.onended = null;
        s.stop();
        s.disconnect();
      } catch {
        /* already stopped */
      }
    }
    this.sources.clear();
    this.nextTime = 0;
    return performance.now() - t0;
  }

  get busy(): boolean {
    return this.sources.size > 0;
  }

  /** 0..1 RMS of what is playing now. */
  level(): number {
    if (!this.sources.size) return 0;
    this.analyser.getFloatTimeDomainData(this.meter);
    let sum = 0;
    for (let i = 0; i < this.meter.length; i++) sum += this.meter[i] * this.meter[i];
    return Math.sqrt(sum / this.meter.length);
  }

  close() {
    this.flush();
    void this.ctx.close().catch(() => undefined);
  }
}
