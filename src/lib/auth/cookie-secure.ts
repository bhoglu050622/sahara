/** Shared `Secure` flag for Sahara HTTP-only cookies (session, sandbox, admin). */
export function cookieSecure(): boolean {
  const raw = process.env.SAHARA_COOKIE_SECURE?.trim().toLowerCase();
  if (raw === "false" || raw === "0") return false;
  if (raw === "true" || raw === "1") return true;
  return process.env.NODE_ENV === "production";
}