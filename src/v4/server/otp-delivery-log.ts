import "server-only";

export type OtpDeliveryChannel = "whatsapp" | "none" | "skipped";

export type OtpDeliveryLogEntry = {
  id: string;
  at: string;
  phoneMasked: string;
  channel: OtpDeliveryChannel;
  status: "sent" | "failed" | "skipped";
  errorCode?: string;
  errorMessage?: string;
};

const MAX_ENTRIES = 200;
const mem: OtpDeliveryLogEntry[] = [];

export function maskPhoneForLog(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return "••••";
  const tail = digits.slice(-4);
  if (phone.startsWith("+91") && digits.length >= 12) return `+91•••••${tail}`;
  return `•••••${tail}`;
}

export function appendOtpDeliveryLog(entry: Omit<OtpDeliveryLogEntry, "id" | "at">): void {
  mem.unshift({
    id: `otp-log-${Date.now()}-${mem.length}`,
    at: new Date().toISOString(),
    ...entry,
  });
  if (mem.length > MAX_ENTRIES) mem.length = MAX_ENTRIES;
}

export function listOtpDeliveryLog(limit = 80): OtpDeliveryLogEntry[] {
  return mem.slice(0, Math.min(limit, MAX_ENTRIES));
}

/** Clears in-memory OTP delivery history (tests only). */
export function resetOtpDeliveryLogForTests(): void {
  mem.length = 0;
}