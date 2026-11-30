import { sendMockOtp } from "@/lib/auth/otp";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { phone?: string };
  if (!body.phone?.trim()) return Response.json({ error: "Phone number required" }, { status: 400 });
  const result = sendMockOtp(body.phone.trim());
  return Response.json(result);
}