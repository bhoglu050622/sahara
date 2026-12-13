import { createHmac, timingSafeEqual } from "node:crypto";

function baseUrl(callbackUrl: string): string {
  const parsed = new URL(callbackUrl);
  return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
}

function safeEqual(a: string, b: string): boolean {
  if (!a || !b) return false;
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return timingSafeEqual(ba, bb);
}

/** Vobiz callback origin check (HMAC-SHA256, baseURL + "." + nonce). */
export function verifyVobizSignatureV3(callbackUrl: string, authToken: string, headers: Headers): boolean {
  const signature = headers.get("x-vobiz-signature-v3") ?? headers.get("X-Vobiz-Signature-V3") ?? "";
  const nonce = headers.get("x-vobiz-signature-v3-nonce") ?? headers.get("X-Vobiz-Signature-V3-Nonce") ?? "";
  if (!signature || !nonce || !authToken) return false;
  const msg = `${baseUrl(callbackUrl)}.${nonce}`;
  const expected = createHmac("sha256", authToken).update(msg).digest("base64");
  return safeEqual(signature, expected);
}

/** V1 covers form parameters — use when acting on callback field values. */
export function verifyVobizSignatureV1(
  callbackUrl: string,
  authToken: string,
  form: Record<string, string>,
  headers: Headers,
): boolean {
  const signature = headers.get("x-vobiz-signature") ?? headers.get("X-Vobiz-Signature") ?? "";
  if (!signature || !authToken) return false;
  const sorted = Object.keys(form)
    .sort()
    .map((k) => `${k}=${form[k] ?? ""}`)
    .join("&");
  const msg = baseUrl(callbackUrl) + sorted;
  const expected = createHmac("sha1", authToken).update(msg).digest("base64");
  return safeEqual(signature, expected);
}

/**
 * Behind a tunnel or proxy, request.url is the local origin (http://localhost:3100/...),
 * but Vobiz signs the public URL. Try the raw URL, the forwarded host/proto, and SAHARA_WEB_URL.
 */
export function verifyVobizRequestV3(request: Request, authToken: string): boolean {
  const raw = new URL(request.url);
  const candidates = new Set<string>([request.url]);
  const fHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const fProto = request.headers.get("x-forwarded-proto") ?? "https";
  if (fHost) candidates.add(fProto.split(",")[0].trim() + "://" + fHost + raw.pathname + raw.search);
  const pub = (process.env.SAHARA_WEB_URL ?? "").trim().replace(/\/$/, "");
  if (pub) candidates.add(pub + raw.pathname + raw.search);
  for (const u of candidates) {
    if (verifyVobizSignatureV3(u, authToken, request.headers)) return true;
  }
  return false;
}
