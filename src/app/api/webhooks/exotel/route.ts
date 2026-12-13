import { processExotelIvrWebhook } from "@/lib/server/exotel-ivr";

export const dynamic = "force-dynamic";

async function readForm(request: Request): Promise<Record<string, string>> {
  const ctype = request.headers.get("content-type") ?? "";
  if (ctype.includes("application/json")) {
    const json = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(json).map(([k, v]) => [k, String(v ?? "")]));
  }
  const form = await request.formData().catch(() => null);
  if (!form) return {};
  const out: Record<string, string> = {};
  form.forEach((v, k) => {
    out[k] = String(v);
  });
  return out;
}

function webBaseFromRequest(request: Request): string {
  const envUrl = (process.env.SAHARA_WEB_URL ?? process.env.WEB_INTERNAL_URL ?? "").trim();
  if (envUrl) return envUrl.replace(/\/$/, "");
  return new URL(request.url).origin;
}

/** Exotel applet passthru / Gather callbacks for keypad-only IVR (WP-16, NO-GO fallback). */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const form = await readForm(request);
  if (url.searchParams.get("callSid")) form.CallSid = url.searchParams.get("callSid")!;
  if (url.searchParams.get("elderId")) form.elderId = url.searchParams.get("elderId")!;

  const { xml, skipped } = await processExotelIvrWebhook(form, webBaseFromRequest(request));
  return new Response(xml, {
    status: 200,
    headers: {
      "content-type": "text/xml; charset=utf-8",
      ...(skipped ? { "x-sahara-exotel-ivr": skipped } : {}),
    },
  });
}

export async function GET(request: Request) {
  return POST(request);
}