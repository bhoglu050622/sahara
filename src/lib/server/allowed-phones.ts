import { toE164 } from "@/lib/phone";
import { normalizeIndianPhone } from "@/lib/validation";

/** Comma-separated allow-list from SAHARA_ALLOWED_PHONES (live sends/calls only). */
export function parseAllowedPhones(raw = process.env.SAHARA_ALLOWED_PHONES ?? ""): Set<string> {
  const out = new Set<string>();
  for (const part of raw.split(/[,;\s]+/)) {
    if (!part.trim()) continue;
    const norm = normalizeIndianPhone(part.trim()) ?? toE164(part.trim());
    out.add(norm);
  }
  return out;
}

export function isAllowedPhone(phone: string): boolean {
  const set = parseAllowedPhones();
  if (set.size === 0) return false;
  const norm = normalizeIndianPhone(phone) ?? toE164(phone);
  return set.has(norm);
}

/** Meta webhooks send `from` without a leading +. */
export function waIdToE164(waId: string): string {
  const digits = waId.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return digits.startsWith("+") ? digits : `+${digits}`;
}