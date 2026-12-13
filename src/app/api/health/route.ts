import { getDemoRungSnapshot } from "@/lib/demo-rung";
import { computeDeepHealth } from "@/lib/demo/deep-health";
import { probeGatewayHttp } from "@/lib/demo/gateway-probe";
import { probeSarvamApi } from "@/lib/demo/sarvam-probe";
import { getSaharaEnv } from "@/lib/env";
import { withStore } from "@/lib/server/store";
import { providerStatuses } from "@/lib/server/providers";
import { readStore, storageInfo } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handleGET(req: Request) {
  const data = readStore();
  const rung = getDemoRungSnapshot();
  const url = new URL(req.url);
  const deep = url.searchParams.get("deep") === "1";

  const base = {
    status: "ok",
    service: "sahara",
    time: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    mode: rung.mode,
    rung: rung.rung,
    prototypeChip: rung.chip,
    liveCallReady: rung.liveCallReady,
    storage: { ...storageInfo(), sessions: data.sessions.length, messages: data.messages.length },
    providers: providerStatuses().map(({ kind, provider, demo }) => ({ kind, provider, demo })),
  };

  const env = getSaharaEnv();
  const gatewayBase =
    env.GATEWAY_INTERNAL_URL ??
    (deep ? "http://127.0.0.1:8080" : undefined);
  const gateway = gatewayBase ? await probeGatewayHttp(gatewayBase) : null;
  const sarvamProbe = deep ? await probeSarvamApi(env.SARVAM_API_KEY) : null;

  if (!deep) {
    return Response.json({
      ...base,
      ...(gateway
        ? {
            gateway: gateway.ok ? `ok (${gateway.carrier})` : "down",
            gatewayDetail: gateway.detail,
          }
        : {}),
    });
  }

  const sarvamOk =
    sarvamProbe?.ok === true || (gateway?.sarvamOk === true && Boolean(env.SARVAM_API_KEY));
  const deepHealth = computeDeepHealth({
    gatewayOk: gateway?.ok ?? false,
    sarvamOk,
  });
  return Response.json({
    ...base,
    rung: deepHealth.envRung ?? deepHealth.suggestedRung,
    suggestedRung: deepHealth.suggestedRung,
    suggestedReason: deepHealth.suggestedReason,
    deepChecks: deepHealth.checks,
    sarvam: sarvamProbe
      ? { ok: sarvamOk, detail: sarvamProbe.detail }
      : undefined,
    ...(gateway
      ? {
          gateway: gateway.ok ? `ok (${gateway.carrier})` : "down",
          gatewayDetail: gateway.detail,
        }
      : {}),
  });
}

export const GET = withStore(handleGET);