import { withStore } from "@/lib/server/store";
import { verifyOtp, normalizePhone } from "@/lib/auth/otp";

export const dynamic = "force-dynamic";

async function handlePOST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { phone?: string; otp?: string };
  if (!body.phone?.trim() || !body.otp?.trim()) {
    return Response.json({ error: "Phone and OTP required" }, { status: 400 });
  }
  const result = await verifyOtp(body.phone, body.otp);
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ phone: normalizePhone(body.phone), verified: true });
}

export const POST = withStore(handlePOST);
