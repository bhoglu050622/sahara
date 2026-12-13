import { readStore } from "@/lib/server/store";
import { getSaharaEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const env = getSaharaEnv();
  const store = readStore();
  const telephony = process.env.SAHARA_TELEPHONY ?? "auto";
  return Response.json({
    ok: true,
    mode: env.mode,
    storeVersion: store.version,
    telephony,
    providers: {
      sarvam: { stub: !process.env.SARVAM_API_KEY },
      gemini: { stub: !process.env.GEMINI_API_KEY },
      wispr: {
        configured: Boolean(process.env.WISPR_API_KEY?.trim()),
        stub: !process.env.WISPR_API_KEY?.trim(),
      },
      exotel: { stub: !process.env.EXOTEL_SID },
      vobiz: { stub: !process.env.VOBIZ_AUTH_ID },
      whatsapp: { stub: !process.env.META_WHATSAPP_TOKEN },
    },
    stub: env.mode === "demo",
  });
}