const PRIVATE_IPV4 = /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/;

export function isPublicHttpsUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host === "0.0.0.0") return false;
  if (host === "[::1]" || host === "::1") return false;
  const ipMatch = /^(\d{1,3}\.){3}\d{1,3}$/.exec(host);
  if (ipMatch && PRIVATE_IPV4.test(host)) return false;
  return true;
}