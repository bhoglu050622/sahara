import { isIP } from "node:net";

const BLOCKED_HOSTS = new Set(["localhost", "metadata.google.internal"]);

function isPrivateIp(host: string): boolean {
  if (!isIP(host)) return false;
  if (host === "127.0.0.1" || host === "::1" || host === "0:0:0:0:0:0:0:1") return true;
  if (host.startsWith("10.")) return true;
  if (host.startsWith("192.168.")) return true;
  const m = /^172\.(\d+)\./.exec(host);
  if (m && Number(m[1]) >= 16 && Number(m[1]) <= 31) return true;
  if (host.startsWith("169.254.")) return true;
  if (host.startsWith("fc") || host.startsWith("fd")) return true;
  if (host.startsWith("fe80:")) return true;
  return false;
}

/** HTTPS outbound only; blocks private IPs and localhost. */
export function assertSafeOutboundUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("invalid_url");
  }
  if (url.protocol !== "https:") throw new Error("https_required");
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (BLOCKED_HOSTS.has(host) || host.endsWith(".localhost")) throw new Error("blocked_host");
  if (isPrivateIp(host)) throw new Error("private_ip");
  return url;
}

import { PROVIDER_TIMEOUT_VOICE_MS } from "./fetch-with-timeout";

export async function probeUrl(
  url: string,
  timeoutMs = PROVIDER_TIMEOUT_VOICE_MS,
): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  const started = Date.now();
  try {
    const safe = assertSafeOutboundUrl(url);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(safe.toString(), { method: "HEAD", signal: ctrl.signal, redirect: "manual" });
    clearTimeout(timer);
    const latencyMs = Date.now() - started;
    if (res.status >= 400 && res.status !== 405) {
      return { ok: false, latencyMs, message: `HTTP ${res.status}` };
    }
    return { ok: true, latencyMs, message: "Reachable" };
  } catch (e) {
    return { ok: false, latencyMs: Date.now() - started, message: e instanceof Error ? e.message : "probe_failed" };
  }
}