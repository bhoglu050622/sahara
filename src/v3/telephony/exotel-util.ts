/** Exotel Passthru wraps DTMF in quotes — trim before use. */
export function trimExotelDigits(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw.replace(/^["']|["']$/g, "").trim();
}