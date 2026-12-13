import type { SessionInput } from "@/lib/types";
import type { Language } from "@/lib/types";
import type { ElderLimits } from "@/lib/types";

export type GatewayElderContext = {
  elderId: string;
  phone?: string;
  salutation: string;
  name: string;
  language: Language;
  callLocale?: string;
  callTime: string;
  condition: import("@/lib/types").Condition;
  limits?: ElderLimits;
  familyName: string;
  ledgerConsentGranted: boolean;
  sessionDate?: string;
};

function webBase(): string {
  return (process.env.SAHARA_WEB_URL ?? process.env.WEB_INTERNAL_URL ?? "http://127.0.0.1:44320").replace(/\/$/, "");
}

function adminHeaders(): HeadersInit {
  const token = process.env.SAHARA_ADMIN_TOKEN?.trim();
  if (!token) throw new Error("SAHARA_ADMIN_TOKEN required for gateway web-client");
  return {
    "content-type": "application/json",
    "x-sahara-admin-token": token,
  };
}

export async function fetchCallContext(elderId: string): Promise<GatewayElderContext> {
  const url = `${webBase()}/api/internal/sessions?elderId=${encodeURIComponent(elderId)}`;
  const res = await fetch(url, { headers: adminHeaders(), cache: "no-store" });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`fetchCallContext ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = (await res.json()) as { context: GatewayElderContext; sessionDate?: string };
  return { ...data.context, sessionDate: data.sessionDate };
}

export async function postGatewayLatency(voiceToVoiceMs: number): Promise<void> {
  const token = process.env.SAHARA_ADMIN_TOKEN?.trim();
  if (!token) return;
  try {
    await fetch(`${webBase()}/api/metrics/latency`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-sahara-admin-token": token },
      body: JSON.stringify({ voiceToVoiceMs: Math.round(voiceToVoiceMs), source: "gateway" }),
    });
  } catch {
    /* best-effort */
  }
}

export async function postGatewayAlert(body: {
  elderId: string;
  sessionId?: string;
  severity: "urgent" | "info";
  reason: string;
  quote?: string;
  category?: string;
}): Promise<void> {
  const res = await fetch(`${webBase()}/api/internal/alerts`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`postGatewayAlert ${res.status}: ${text.slice(0, 200)}`);
  }
}

import type { FlowInput, FlowOutput } from "@/v3/contracts";

export async function postGatewayFlowStart(body: {
  elderId: string;
  carrier: "vobiz_stream" | "fake" | "browser" | "exotel_ivr" | "exotel_stream";
  providerCallSid?: string;
  callId?: string;
}): Promise<{ callId: string; output: FlowOutput }> {
  const res = await fetch(`${webBase()}/api/v3/telephony/gateway/start`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`postGatewayFlowStart ${res.status}: ${text.slice(0, 200)}`);
  }
  return (await res.json()) as { callId: string; output: FlowOutput };
}

export async function postGatewayFlowInput(
  callId: string,
  input: FlowInput,
  carrier: "vobiz_stream" | "fake" | "browser" | "exotel_ivr" | "exotel_stream" = "vobiz_stream",
  elderId?: string,
): Promise<FlowOutput> {
  const res = await fetch(`${webBase()}/api/v3/telephony/gateway/${encodeURIComponent(callId)}/input`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify(elderId ? { carrier, input, elderId } : { carrier, input }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`postGatewayFlowInput ${res.status}: ${text.slice(0, 200)}`);
  }
  return (await res.json()) as FlowOutput;
}

export async function postGatewayCallEvent(body: {
  callId: string;
  carrier: string;
  kind: string;
  data?: Record<string, unknown>;
}): Promise<void> {
  try {
    const res = await fetch(`${webBase()}/api/v3/internal/call-events`, {
      method: "POST",
      headers: adminHeaders(),
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      console.warn(`[sahara-gateway] call-event ${body.kind} failed: ${res.status} ${text.slice(0, 120)}`);
    }
  } catch (err) {
    console.warn("[sahara-gateway] call-event post failed:", err instanceof Error ? err.message : String(err));
  }
}

export async function postGatewaySession(body: {
  callId: string;
  elderId: string;
  carrier?: string;
  session: SessionInput & { status: string; source?: "browser" | "phone" };
}): Promise<{ id: string; status: string }> {
  const res = await fetch(`${webBase()}/api/internal/sessions`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify(body),
  });
  if (!res.ok && res.status !== 200) {
    const text = await res.text();
    throw new Error(`postGatewaySession ${res.status}: ${text.slice(0, 200)}`);
  }
  const data = (await res.json()) as { session: { id: string; status: string } };
  return { id: data.session.id, status: data.session.status };
}