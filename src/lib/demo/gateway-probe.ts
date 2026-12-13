export type GatewayProbe = {
  ok: boolean;
  carrier: string;
  stt: string;
  detail: string;
  sarvamOk?: boolean;
  sarvamDetail?: string;
};

/** HTTP probe for the internal voice gateway (compose / live). */
export async function probeGatewayHttp(baseUrl: string, timeoutMs = 4000): Promise<GatewayProbe> {
  const base = baseUrl.replace(/\/$/, "");
  if (!base) {
    return { ok: false, carrier: "unknown", stt: "unknown", detail: "GATEWAY_INTERNAL_URL unset" };
  }
  try {
    const res = await fetch(`${base}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      carrier?: string;
      stt?: string;
      sarvam?: { ok?: boolean; detail?: string };
    };
    const carrier = body.carrier ?? "fake";
    const stt = body.stt ?? "stub";
    const sarvamOk = body.sarvam?.ok;
    const sarvamDetail = body.sarvam?.detail;
    if (!res.ok || body.ok === false) {
      return { ok: false, carrier, stt, detail: `Gateway HTTP ${res.status}`, sarvamOk, sarvamDetail };
    }
    return {
      ok: true,
      carrier,
      stt,
      detail: `Gateway ok (${carrier} carrier, ${stt} STT)`,
      sarvamOk,
      sarvamDetail,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, carrier: "unknown", stt: "unknown", detail: `Gateway unreachable: ${msg}` };
  }
}