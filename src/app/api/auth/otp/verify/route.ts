import { verifyMockOtp, normalizePhone } from "@/lib/auth/otp";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { phone?: string; otp?: string };
  if (!body.phone?.trim() || !body.otp?.trim()) {
    return Response.json({ error: "Phone and OTP required" }, { status: 400 });
  }
  const ok = verifyMockOtp(body.phone, body.otp);
  if (!ok) return Response.json({ error: "Invalid OTP" }, { status: 401 });
  return Response.json({ phone: normalizePhone(body.phone), verified: true });
}