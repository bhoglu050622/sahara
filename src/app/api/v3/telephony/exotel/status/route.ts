import { emit } from "@/v3/core/events";
import { getRepo, withV3Store } from "@/v3/core/repo";
import { callIdForSid, bindCallSid } from "@/v3/telephony/persist";
import { scheduleCallRetry } from "@/v3/telephony/schedules";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const url = new URL(req.url);
  const ct = req.headers.get("content-type") ?? "";
  let form: Record<string, string> = {};
  if (ct.includes("application/json")) {
    form = (await req.json().catch(() => ({}))) as Record<string, string>;
  } else if (ct.includes("form")) {
    form = Object.fromEntries(
      await req.formData().then((f) => [...f.entries()].map(([k, v]) => [k, String(v)])),
    );
  } else {
    const text = await req.text().catch(() => "");
    if (text.trim().startsWith("{")) {
      try {
        form = JSON.parse(text) as Record<string, string>;
      } catch {
        form = {};
      }
    }
  }
  const status = (form.Status ?? form.CallStatus ?? url.searchParams.get("Status") ?? "").toLowerCase();
  const callSid = form.CallSid ?? form.Sid ?? url.searchParams.get("CallSid") ?? "";
  let callId = callIdForSid(callSid);
  if (!callId && form.CustomField) {
    try {
      const cf = JSON.parse(form.CustomField) as { callId?: string };
      if (cf.callId) {
        callId = cf.callId;
        bindCallSid(callSid, callId);
      }
    } catch {
      /* ignore */
    }
  }
  if (!callId) return Response.json({ ok: true, ignored: true });

  const call = getRepo().call(callId);
  const carrier = call?.carrier ?? "exotel_ivr";

  if (status.includes("no-answer") || status === "busy" || status === "failed") {
    emit(callId, carrier, { kind: "call.no_answer" });
    withV3Store((data) => {
      const c = data.calls?.find((x) => x.id === callId);
      if (c) c.phase = "no_answer";
    });
    if (call && call.reason !== "retry") {
      scheduleCallRetry(callId, call.elderId);
    }
  }
  if (status.includes("completed") || status.includes("answered")) {
    if (status.includes("answered")) emit(callId, carrier, { kind: "call.answered" });
    if (status.includes("completed")) emit(callId, carrier, { kind: "call.ended" });
  }
  return Response.json({ ok: true });
}