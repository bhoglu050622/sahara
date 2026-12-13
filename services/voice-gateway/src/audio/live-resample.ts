import { mulawToPcm16, pcm16ToMulaw } from "./mulaw";

/**
 * Streaming sample-rate converters for the Gemini Live phone bridge.
 *   inbound : μ-law 8 kHz (Vobiz)  → PCM16 16 kHz (Gemini Live input)
 *   outbound: PCM16 24 kHz (Gemini Live output) → μ-law 8 kHz (Vobiz playAudio)
 * Both keep state across chunks, so odd chunk boundaries never click.
 */

/** 8 kHz μ-law → 16 kHz PCM16 (linear interpolation, stateful). */
export class MulawToPcm16k {
  private prev = 0;
  convert(mulaw: Uint8Array): Int16Array {
    const pcm8 = mulawToPcm16(mulaw);
    const out = new Int16Array(pcm8.length * 2);
    for (let i = 0; i < pcm8.length; i++) {
      const cur = pcm8[i]!;
      out[2 * i] = (this.prev + cur) >> 1;
      out[2 * i + 1] = cur;
      this.prev = cur;
    }
    return out;
  }
  reset() {
    this.prev = 0;
  }
}

const TAPS = 15;
const DECIM = 3;
/** Windowed-sinc low-pass (≈3.6 kHz at 24 kHz) so 24 → 8 kHz decimation does not alias. */
const FIR: Float64Array = (() => {
  const fc = 3600 / 24_000;
  const h = new Float64Array(TAPS);
  const mid = (TAPS - 1) / 2;
  let sum = 0;
  for (let n = 0; n < TAPS; n++) {
    const x = n - mid;
    const sinc = x === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * x) / (Math.PI * x);
    const w = 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / (TAPS - 1));
    h[n] = sinc * w;
    sum += h[n]!;
  }
  for (let n = 0; n < TAPS; n++) h[n] = h[n]! / sum;
  return h;
})();

/** Little-endian PCM16 bytes → Int16Array without alignment requirements. */
export function pcm16FromBytes(bytes: Uint8Array): Int16Array {
  const n = bytes.length >> 1;
  const out = new Int16Array(n);
  for (let i = 0; i < n; i++) {
    const v = bytes[2 * i]! | (bytes[2 * i + 1]! << 8);
    out[i] = v & 0x8000 ? v - 0x10000 : v;
  }
  return out;
}

/** 24 kHz PCM16 (raw LE bytes, any chunking) → 8 kHz μ-law. */
export class Pcm24kToMulaw8k {
  private tail = new Float64Array(0);
  private leftoverByte: number | null = null;
  private phase = 0;

  convertBytes(chunk: Uint8Array): Uint8Array {
    let bytes = chunk;
    if (this.leftoverByte !== null) {
      const joined = new Uint8Array(chunk.length + 1);
      joined[0] = this.leftoverByte;
      joined.set(chunk, 1);
      bytes = joined;
      this.leftoverByte = null;
    }
    if (bytes.length & 1) {
      this.leftoverByte = bytes[bytes.length - 1]!;
      bytes = bytes.subarray(0, bytes.length - 1);
    }
    return this.convert(pcm16FromBytes(bytes));
  }

  convert(pcm24: Int16Array): Uint8Array {
    const buf = new Float64Array(this.tail.length + pcm24.length);
    buf.set(this.tail, 0);
    for (let i = 0; i < pcm24.length; i++) buf[this.tail.length + i] = pcm24[i]!;
    const out: number[] = [];
    // Output sample k needs buf[start .. start+TAPS-1]; start advances by DECIM.
    let start = this.phase;
    while (start + TAPS <= buf.length) {
      let acc = 0;
      for (let t = 0; t < TAPS; t++) acc += buf[start + t]! * FIR[t]!;
      out.push(Math.max(-32768, Math.min(32767, Math.round(acc))));
      start += DECIM;
    }
    const keepFrom = Math.min(start, buf.length);
    this.tail = buf.slice(keepFrom);
    this.phase = start - keepFrom; // 0 when start <= buf.length
    return pcm16ToMulaw(Int16Array.from(out));
  }

  reset() {
    this.tail = new Float64Array(0);
    this.leftoverByte = null;
    this.phase = 0;
  }
}
