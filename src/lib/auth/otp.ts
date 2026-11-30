import { normalizeIndianPhone } from "@/lib/validation";
import { DEMO_OTP } from "./constants";

const pending = new Map<string, { code: string; exp: number }>();

export function normalizePhone(input: string): string {
  const indian = normalizeIndianPhone(input);
  if (indian) return indian;
  const digits = input.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (input.startsWith("+")) return `+${digits}`;
  return `+${digits}`;
}

export function sendMockOtp(phone: string): { phone: string; demoCode: string; message: string } {
  const normalized = normalizePhone(phone);
  const code = DEMO_OTP;
  pending.set(normalized, { code, exp: Date.now() + 10 * 60_000 });
  return {
    phone: normalized,
    demoCode: code,
    message: "Sandbox: no SMS sent. Use the code shown on screen or any 6 digits.",
  };
}

export function verifyMockOtp(phone: string, otp: string): boolean {
  const normalized = normalizePhone(phone);
  const clean = otp.replace(/\D/g, "");
  if (clean.length !== 6) return false;
  const entry = pending.get(normalized);
  if (entry && entry.exp > Date.now() && clean === entry.code.replace(/\D/g, "")) {
    pending.delete(normalized);
    return true;
  }
  // Sandbox: accept any 6-digit code (judges and demos).
  if (/^\d{6}$/.test(clean)) {
    pending.delete(normalized);
    return true;
  }
  return false;
}