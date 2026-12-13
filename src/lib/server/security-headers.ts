/**
 * Origins the browser call may open a WebSocket to (the local voice gateway, plus a
 * public gateway URL when one is configured at build time). Nothing else.
 */
export function gatewayConnectSources(env: Record<string, string | undefined> = process.env): string[] {
  const out = new Set<string>(["ws://127.0.0.1:8080", "ws://localhost:8080"]);
  const pub = env.GATEWAY_PUBLIC_WSS_URL?.trim();
  if (pub) {
    try {
      const u = new URL(pub);
      if (u.protocol === "ws:" || u.protocol === "wss:") out.add(`${u.protocol}//${u.host}`);
    } catch {
      /* ignore malformed */
    }
  }
  return [...out];
}

/** Gemini Live (ephemeral-token WebSocket) + the local voice gateway on :8787. */
export const LIVE_CONNECT_SOURCES = ["wss://generativelanguage.googleapis.com", "ws://127.0.0.1:8787", "ws://localhost:8787"];

function museFrameAndConnect(env: Record<string, string | undefined> = process.env): string[] {
  const endpoint = env.MUSE_ENDPOINT?.trim();
  if (!endpoint) return [];
  try {
    const u = new URL(endpoint);
    return [u.origin];
  } catch {
    return [];
  }
}

export function buildContentSecurityPolicy(env: Record<string, string | undefined> = process.env): string {
  const extraConnect = museFrameAndConnect(env);
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' ${[...gatewayConnectSources(env), ...LIVE_CONNECT_SOURCES, ...extraConnect].join(" ")}`.trim(),
    "media-src 'self' blob:",
    `frame-src 'self' ${extraConnect.join(" ")}`.trim(),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

/** Shared security headers for next.config and tests. */
export const SECURITY_HEADERS: { key: string; value: string }[] = [
  {
    key: "Content-Security-Policy",
    value: buildContentSecurityPolicy(),
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "microphone=(self), camera=(self), geolocation=()" },
  { key: "X-Content-Type-Options", value: "nosniff" },
];