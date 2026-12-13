import { createHmac, timingSafeEqual } from "node:crypto";

const DEV_FALLBACK = "dev-stream-signing-secret-32chars-min";

function secret(): string {
  return process.env.STREAM_SIGNING_SECRET?.trim() || DEV_FALLBACK;
}

export type StreamParams = {
  callId: string;
  elderId: string;
  attempt: string;
  exp: string;
};

export function signStreamParams(params: StreamParams): string {
  const payload = `${params.callId}|${params.elderId}|${params.attempt}|${params.exp}`;
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

export function verifyStreamParams(params: StreamParams, sig: string): boolean {
  if (!sig || sig.length !== 64) return false;
  const expected = signStreamParams(params);
  try {
    return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(sig, "hex"));
  } catch {
    return false;
  }
}

export function streamExpired(exp: string, nowSec = Math.floor(Date.now() / 1000)): boolean {
  const n = Number(exp);
  return !Number.isFinite(n) || n < nowSec;
}