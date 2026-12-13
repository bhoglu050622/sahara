import { getMasterKey } from "@/v4/server/master-key";
import { apiError } from "@/v4/server/errors";
import { settingsPutBody } from "@/v4/server/schemas";
import { requireAdminMutation, requireAdminSession } from "@/v4/server/rbac";
import { readSettings, writeSettings } from "@/v4/server/settings";
import { publishEvent } from "@/v4/runtime/bus";
import { CAST, PROVIDER_IDS, type ProviderId } from "@/v4/contracts";

export const dynamic = "force-dynamic";

function publicSettings() {
  const s = readSettings();
  return {
    mode: s.mode,
    providerModes: s.providerModes,
    killSwitches: s.killSwitches,
    allowedPhones: s.allowedPhones,
    spendCaps: Object.fromEntries(
      Object.entries(s.spendCaps).map(([k, v]) => [k, { dailyUnits: v.dailyUnits }]),
    ),
  };
}

export async function GET(request: Request) {
  const gate = await requireAdminSession(request);
  if (!gate.ok) return gate.response;
  return Response.json(publicSettings(), { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const gate = await requireAdminMutation(request);
  if (!gate.ok) return gate.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("bad_body", "Invalid JSON", 400);
  }
  const parsed = settingsPutBody.safeParse(body);
  if (!parsed.success) return apiError("validation", "Invalid settings", 400);

  if (parsed.data.mode === "live") {
    if (process.env.NODE_ENV === "production" && !getMasterKey()) {
      return apiError("misconfigured", "Live mode requires ADMIN_MASTER_KEY", 403);
    }
  }

  const cur = readSettings();
  writeSettings({
    mode: parsed.data.mode ?? cur.mode,
    providerModes: { ...cur.providerModes, ...(parsed.data.providerModes ?? {}) },
    killSwitches: { ...cur.killSwitches, ...(parsed.data.killSwitches ?? {}) },
    allowedPhones: parsed.data.allowedPhones ?? cur.allowedPhones,
    spendCaps: parsed.data.spendCaps
      ? (PROVIDER_IDS as readonly string[]).reduce(
          (acc, id) => {
            const cap = parsed.data.spendCaps?.[id as ProviderId];
            if (cap) acc[id as ProviderId] = { ...cur.spendCaps[id as ProviderId], dailyUnits: cap.dailyUnits };
            else acc[id as ProviderId] = cur.spendCaps[id as ProviderId];
            return acc;
          },
          { ...cur.spendCaps },
        )
      : cur.spendCaps,
  });

  if (parsed.data.mode) {
    publishEvent({
      type: "mode.changed",
      source: "admin",
      elderId: CAST.elder.id,
      payload: { mode: parsed.data.mode },
    });
  }

  return Response.json(publicSettings(), { headers: { "Cache-Control": "no-store" } });
}