import { isAllowedPhone } from "@/lib/server/allowed-phones";
import { toE164 } from "@/lib/phone";
import { readStore } from "@/lib/server/store";
import { emit } from "@/v3/core/events";
import { getElder } from "@/lib/server/elders";
import { recordMissedInbound } from "@/v3/telephony/exotel-handlers";
import { scheduleMissedCallback } from "@/v3/telephony/schedules";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const from = url.searchParams.get("CallFrom") ?? url.searchParams.get("From") ?? "";
  const phone = toE164(from.replace(/\s/g, "") || "+910000000000");

  if (process.env.SAHARA_MODE === "live" && !isAllowedPhone(phone)) {
    return new Response(null, { status: 200 });
  }

  const store = readStore();
  const elder = store.elders.find((e) => toE164(e.phone) === phone);
  const gate = recordMissedInbound(phone);
  if (!gate.ok) return new Response(null, { status: 200 });

  const elderId = elder?.id ?? "demo-elder-papa-ji";
  emit(`missed-${phone}-${Date.now()}`, "exotel_ivr", {
    kind: "missedcall.received",
    data: { from: phone, elderId },
  });
  scheduleMissedCallback(elderId, phone);
  emit(`missed-${phone}`, "exotel_ivr", {
    kind: "callback.scheduled",
    data: { elderId, from: phone, delayMs: 20_000 },
  });
  void getElder(store, elderId);
  return new Response(null, { status: 200 });
}