import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { cookies } from "next/headers";
import { canPlaceManualCall } from "@/lib/server/consent";
import { placeCall, telephonyProvider } from "@/lib/server/providers";
import { getSaharaEnv } from "@/lib/env";
import { isAllowedPhone } from "@/lib/server/allowed-phones";
import { toE164 } from "@/lib/phone";
import { DEMO_ELDER_PHONE, LEGACY_DEMO_ELDER_PHONE } from "@/lib/auth/constants";
import { readStore } from "@/lib/server/store";
import { rateLimitRequest } from "@/lib/server/ratelimit";
import { UI_LOCALE_COOKIE, parseUiLocale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

/** "Start call now": places a telephony call when a carrier key is set; the browser simulator runs either way. */
async function handlePOST(request: Request, auth: AuthContext) {
  const elder = auth.elder;
  if (!elder) return Response.json({ error: "No elder profile" }, { status: 404 });
  const limited = await rateLimitRequest(request, "calls-elder-hour", elder.id);
  if (limited) return limited;

  const consents = readStore().consents ?? [];
  if (!canPlaceManualCall(elder.id, consents)) {
    return Response.json(
      {
        error: "Calls paused",
        detail: "Elder declined or revoked consent. Scheduled calls are off until they agree again.",
        detailHi: "बुज़ुर्ग ने सहमति नहीं दी या कॉल रोक दी। दोबारा हाँ कहने तक रोज़ की कॉल बंद रहेगी।",
      },
      { status: 403 },
    );
  }

  const mode = getSaharaEnv().mode;
  const tel = telephonyProvider();
  const pilotPhone = process.env.SAHARA_PILOT_PHONE?.trim();
  // A legacy seeded number can still sit in an old store row; it always maps to the current demo number.
  const elderE164 = toE164(elder.phone);
  const canonicalPhone = elderE164 === LEGACY_DEMO_ELDER_PHONE ? DEMO_ELDER_PHONE : elderE164;
  const resolvedPhone =
    pilotPhone && canonicalPhone === DEMO_ELDER_PHONE ? toE164(pilotPhone) : canonicalPhone;
  const targetElder = resolvedPhone !== elder.phone ? { ...elder, phone: resolvedPhone } : elder;
  if (mode === "live" && (tel === "vobiz" || tel === "exotel_ivr") && !isAllowedPhone(resolvedPhone)) {
    return Response.json(
      {
        error: "Not allow-listed",
        detail: "This phone is not on SAHARA_ALLOWED_PHONES. Refused before dialing.",
        detailHi: "यह नंबर SAHARA_ALLOWED_PHONES पर नहीं है। डायल करने से पहले रोक दिया।",
        placed: false,
        provider: tel,
      },
      { status: 403 },
    );
  }

  const result = await placeCall(targetElder);
  const locale = parseUiLocale((await cookies()).get(UI_LOCALE_COOKIE)?.value ?? auth.user.uiLocale);
  return Response.json(locale === "hi" && result.detailHi ? { ...result, detail: result.detailHi } : result);
}

export const POST = withAuth(handlePOST, { elderScope: true });