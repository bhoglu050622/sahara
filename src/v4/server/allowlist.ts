import "server-only";
import { toE164 } from "@/lib/phone";
import { normalizeIndianPhone } from "@/lib/validation";
import { readSettings } from "./settings";

/** Live-mode allow-list from /admin settings or SAHARA_ALLOWED_PHONES. */
export function liveAllowlistPhones(): string[] {
  const settings = readSettings();
  if (settings.allowedPhones.length) return [...settings.allowedPhones];
  const raw = process.env.SAHARA_ALLOWED_PHONES ?? "";
  return raw
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((p) => normalizeIndianPhone(p) ?? toE164(p));
}

export function isPhoneOnLiveAllowlist(e164: string): boolean {
  const allowed = liveAllowlistPhones();
  if (!allowed.length) return false;
  const norm = normalizeIndianPhone(e164) ?? toE164(e164);
  return allowed.includes(norm);
}

/** Outbound call/message guard for live mode. */
export function assertPhoneAllowed(e164: string): void {
  const settings = readSettings();
  if (settings.mode !== "live" && process.env.SAHARA_MODE !== "live") return;
  const allowed = liveAllowlistPhones();
  if (allowed.length === 0) throw new Error("allowlist_empty");
  const norm = normalizeIndianPhone(e164) ?? toE164(e164);
  if (!allowed.includes(norm)) throw new Error("phone_not_allowed");
}