import { withStore } from "@/lib/server/store";
import { issueOtp, OtpDeliveryError, OtpRateLimitError } from "@/lib/auth/otp";
import { normalizeIndianPhone } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function handlePOST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { phone?: string };
  if (!body.phone?.trim()) return Response.json({ error: "Phone number required" }, { status: 400 });
  // Reject typos before an account gets created on a number nobody can receive an OTP on.
  const phone = normalizeIndianPhone(body.phone.trim());
  if (!phone) return Response.json({ error: "Enter a valid 10-digit Indian mobile number" }, { status: 422 });
  try {
    const result = await issueOtp(phone, req);
    return Response.json(result);
  } catch (e) {
    if (e instanceof OtpRateLimitError) return Response.json({ error: e.message }, { status: 429 });
    if (e instanceof OtpDeliveryError) {
      return Response.json({ error: e.message, code: e.code }, { status: e.status });
    }
    throw e;
  }
}

export const POST = withStore(handlePOST);
