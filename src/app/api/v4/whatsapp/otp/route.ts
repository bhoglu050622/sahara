import { createHash, randomInt } from "node:crypto";
import { z } from "zod";
import { persistRow } from "@/lib/hydrogen/persist";

export const dynamic = "force-dynamic";

const Body = z.object({
  phone: z.string().min(10).max(20),
});

function toWhatsApp(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return digits;
  return null;
}

export async function POST(req: Request) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    return Response.json(
      { error: "WhatsApp Cloud API is not configured. Set WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID." },
      { status: 503 },
    );
  }

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ error: "Phone number required" }, { status: 400 });
  const to = toWhatsApp(parsed.data.phone);
  if (!to) return Response.json({ error: "Enter a valid 10-digit Indian mobile number." }, { status: 422 });

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const codeHash = createHash("sha256").update(`${to}:${code}`).digest("hex");
  const template = process.env.WHATSAPP_OTP_TEMPLATE || "sahara_otp";

  const sent = await fetch(`https://graph.facebook.com/v21.0/${phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: template,
        language: { code: "en" },
        components: [{ type: "body", parameters: [{ type: "text", text: code }] }],
      },
    }),
  });

  if (!sent.ok) {
    return Response.json({ error: "WhatsApp could not send the code." }, { status: 502 });
  }

  persistRow("otp_requests", {
    phone_e164: `+${to}`,
    code_hash: codeHash,
    expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  });

  return Response.json({ ok: true, sent: true });
}
