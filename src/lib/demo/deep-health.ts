import type { DemoRung } from "@/lib/demo-rung";
import { getSaharaEnv } from "@/lib/env";

export type DeepHealthCheck = {
  id: string;
  ok: boolean;
  detail: string;
};

export type DeepHealthSnapshot = {
  checks: DeepHealthCheck[];
  suggestedRung: DemoRung;
  suggestedReason: string;
  /** Presenter override from env (still listed for transparency). */
  envRung: DemoRung | null;
};

function parseEnvRung(): DemoRung | null {
  const raw = process.env.SAHARA_DEMO_RUNG?.trim();
  const n = raw ? Number.parseInt(raw, 10) : Number.NaN;
  if (n === 0 || n === 1 || n === 2 || n === 3) return n;
  return null;
}

export function computeDeepHealth(opts?: { gatewayOk?: boolean; sarvamOk?: boolean }): DeepHealthSnapshot {
  const env = getSaharaEnv();
  const gatewayOk = opts?.gatewayOk ?? Boolean(env.GATEWAY_PUBLIC_WSS_URL || env.GATEWAY_INTERNAL_URL);
  const sarvam = opts?.sarvamOk ?? Boolean(env.SARVAM_API_KEY);
  const vobiz = Boolean(env.VOBIZ_AUTH_ID && env.VOBIZ_AUTH_TOKEN && env.VOBIZ_FROM_NUMBER);
  const streamSign =
    Boolean(env.STREAM_SIGNING_SECRET) || env.mode === "demo";

  const checks: DeepHealthCheck[] = [
    {
      id: "gateway",
      ok: gatewayOk,
      detail: gatewayOk ? "Voice gateway reachable on :8080" : "Voice gateway unreachable — offline voice (L2)",
    },
    {
      id: "sarvam_stt",
      ok: sarvam,
      detail: sarvam
        ? "Sarvam STT/TTS reachable (Saaras + Bulbul)"
        : "Sarvam unreachable or key missing — L2 offline voice",
    },
    {
      id: "vobiz",
      ok: vobiz,
      detail: vobiz ? "Vobiz sandbox keys present (L0)" : "Vobiz not configured — no live phone table demo",
    },
    {
      id: "stream_sign",
      ok: streamSign,
      detail: streamSign ? "Stream signing OK for demo/live" : "STREAM_SIGNING_SECRET required in live mode",
    },
  ];

  const envRung = parseEnvRung();
  let suggestedRung: DemoRung = env.mode === "live" ? 1 : 2;
  let suggestedReason = env.mode === "live" ? "Default live browser gateway (L1)" : "Default offline browser engine (L2)";

  if (envRung !== null) {
    suggestedRung = envRung;
    suggestedReason = `SAHARA_DEMO_RUNG=${envRung} override`;
  } else if (vobiz && gatewayOk && sarvam) {
    suggestedRung = 0;
    suggestedReason = "Vobiz + gateway + Sarvam green — highest rung L0 available";
  } else if (gatewayOk && sarvam) {
    suggestedRung = 1;
    suggestedReason = "Gateway + Sarvam green — browser via gateway (L1)";
  } else if (!gatewayOk || !sarvam) {
    suggestedRung = 2;
    suggestedReason = !gatewayOk
      ? "Gateway unreachable or unset — local cached clips (L2)"
      : "Sarvam STT not configured — local engine (L2)";
  }

  return { checks, suggestedRung, suggestedReason, envRung };
}