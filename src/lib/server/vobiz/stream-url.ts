import { signStreamParams } from "../../../../services/voice-gateway/src/stream-sign";

export type SignedVobizStreamQuery = {
  callId: string;
  elderId: string;
  attempt: string;
  exp: string;
  sig: string;
};

export function buildSignedVobizStreamQuery(
  input: { callId: string; elderId: string; attempt: number },
  ttlSec = 3600,
  nowSec = Math.floor(Date.now() / 1000),
): SignedVobizStreamQuery {
  const exp = String(nowSec + ttlSec);
  const attempt = String(input.attempt);
  const sig = signStreamParams({
    callId: input.callId,
    elderId: input.elderId,
    attempt,
    exp,
  });
  return { callId: input.callId, elderId: input.elderId, attempt, exp, sig };
}

export function publicVobizStreamPath(query: SignedVobizStreamQuery): string {
  const q = new URLSearchParams({
    callId: query.callId,
    elderId: query.elderId,
    attempt: query.attempt,
    exp: query.exp,
    sig: query.sig,
  });
  return `/vobiz?${q.toString()}`;
}

export function publicVobizStreamWssUrl(gatewayPublicWssBase: string, query: SignedVobizStreamQuery): string {
  const base = gatewayPublicWssBase.replace(/\/$/, "");
  return `${base}${publicVobizStreamPath(query)}`;
}