import { handlePassthru } from "@/v3/telephony/exotel-handlers";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const t0 = Date.now();
  const res = await handlePassthru({
    step: url.searchParams.get("step") ?? "start",
    callSid: url.searchParams.get("CallSid") ?? url.searchParams.get("callSid") ?? "",
    digits: url.searchParams.get("digits"),
    callFrom: url.searchParams.get("CallFrom"),
    customField: url.searchParams.get("CustomField"),
  });
  res.headers.set("x-sahara-passthru-ms", String(Date.now() - t0));
  return res;
}