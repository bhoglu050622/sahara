import { verifyVobizRequestV3 } from "@/lib/server/vobiz/signature";
import { resolveVobizCreds } from "@/lib/server/vobiz/client";
import { processVobizStatusWebhook } from "@/lib/server/vobiz/webhook";

export const dynamic = "force-dynamic";

const env = (name: string) => (process.env[name] ?? "").trim();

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

function verifyRequest(request: Request): boolean {
  const token = env("VOBIZ_AUTH_TOKEN") || resolveVobizCreds()?.token || "";
  if (!token) return process.env.SAHARA_MODE !== "live";
  return verifyVobizRequestV3(request, token);
}

/** Ring, hangup, and stream status callbacks for Vobiz L0 calls. */
export async function POST(request: Request) {
  if (!verifyRequest(request)) {
    return Response.json({ error: "Invalid signature" }, { status: 401 });
  }
  const form = await readForm(request);
  const result = await processVobizStatusWebhook(form);
  return Response.json(result);
}