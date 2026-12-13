import { randomUUID } from "node:crypto";
import { signStreamParams } from "../../../../services/voice-gateway/src/stream-sign";
import type { SignedVobizStreamQuery } from "@/lib/server/vobiz/stream-url";

export function buildSignedBrowserStreamQuery(input: {
  elderId: string;
  persona: string;
  callId?: string;
  attempt?: number;
  ttlSec?: number;
  nowSec?: number;
}): SignedVobizStreamQuery & { persona: string } {
  const callId = input.callId ?? `browser-${randomUUID()}`;
  const attempt = String(input.attempt ?? 1);
  const nowSec = input.nowSec ?? Math.floor(Date.now() / 1000);
  const ttlSec = input.ttlSec ?? 3600;
  const exp = String(nowSec + ttlSec);
  const sig = signStreamParams({ callId, elderId: input.elderId, attempt, exp });
  return { callId, elderId: input.elderId, attempt, exp, sig, persona: input.persona };
}

export function publicBrowserStreamPath(query: SignedVobizStreamQuery & { persona: string }): string {
  const q = new URLSearchParams({
    callId: query.callId,
    elderId: query.elderId,
    attempt: query.attempt,
    exp: query.exp,
    sig: query.sig,
    persona: query.persona,
  });
  return `/browser?${q.toString()}`;
}

export function publicBrowserStreamWssUrl(gatewayPublicWssBase: string, query: SignedVobizStreamQuery & { persona: string }): string {
  const base = gatewayPublicWssBase.replace(/\/$/, "");
  return `${base}${publicBrowserStreamPath(query)}`;
}