/** Downsample 16 kHz mono PCM to 8 kHz (simple decimation — fine for speech tests). */

export function downsample16kTo8k(pcm16k: Int16Array): Int16Array {
  const outLen = Math.floor(pcm16k.length / 2);
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) out[i] = pcm16k[i * 2]!;
  return out;
}