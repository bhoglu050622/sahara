import type { Carrier, TelephonyAdapter } from "@/v3/contracts";
import { exotelApiConfigured } from "@/lib/server/exotel/client";
import { vobizConfigured } from "@/lib/server/vobiz/client";
import { getElder } from "@/lib/server/elders";
import { readStore } from "@/lib/server/store";
import { placeExotelIvrOutboundCall } from "@/lib/server/exotel/client";
import { placeVobizOutboundCall } from "@/lib/server/vobiz/client";
import { vobizFinaleGo } from "@/lib/server/exotel-ivr";

export function telephonyEnvCarrier(): Carrier | "auto" {
  const raw = (process.env.SAHARA_TELEPHONY ?? "auto").trim().toLowerCase();
  if (raw === "auto") return "auto";
  if (raw === "exotel_ivr" || raw === "vobiz_stream" || raw === "fake" || raw === "browser") return raw;
  return "auto";
}

export function resolveCarrier(preferred?: Carrier): Carrier {
  const env = telephonyEnvCarrier();
  if (preferred && preferred !== "fake") return preferred;
  if (env !== "auto") return env === "browser" ? "fake" : env;

  if (vobizFinaleGo() && vobizConfigured()) return "vobiz_stream";
  if (exotelApiConfigured()) return "exotel_ivr";
  return "fake";
}

function fakeAdapter(): TelephonyAdapter {
  return {
    carrier: "fake",
    capabilities: { liveVoice: false, dtmf: true, inboundMissedCall: false },
    async placeCall() {
      return { placed: true, providerCallSid: `fake-${Date.now()}` };
    },
  };
}

function exotelAdapter(): TelephonyAdapter {
  return {
    carrier: "exotel_ivr",
    capabilities: { liveVoice: false, dtmf: true, inboundMissedCall: true },
    async placeCall(i) {
      const elder = getElder(readStore(), i.elderId);
      if (!elder) return { placed: false, error: "elder not found" };
      const r = await placeExotelIvrOutboundCall(elder, i.callId);
      if (!r.ok || !r.placed) return { placed: false, error: r.detail };
      return { placed: true, providerCallSid: r.callSid };
    },
  };
}

function vobizAdapter(): TelephonyAdapter {
  return {
    carrier: "vobiz_stream",
    capabilities: { liveVoice: true, dtmf: true, inboundMissedCall: false },
    async placeCall(i) {
      const elder = getElder(readStore(), i.elderId);
      if (!elder) return { placed: false, error: "elder not found" };
      const r = await placeVobizOutboundCall(elder, i.callId);
      if (!r.ok) return { placed: false, error: r.detail };
      return { placed: true, providerCallSid: "callId" in r ? r.callId : i.callId };
    },
  };
}

export function getAdapter(carrier?: Carrier): TelephonyAdapter {
  const c = resolveCarrier(carrier);
  if (c === "vobiz_stream") return vobizAdapter();
  if (c === "exotel_ivr") return exotelAdapter();
  return fakeAdapter();
}