import type { ProviderId } from "@/v4/contracts";
import { getMasterKey } from "@/v4/server/master-key";
import { encryptProviderConfig, deleteProviderConfig } from "@/v4/server/vault";
import { apiError } from "@/v4/server/errors";
import { listProviderPublicStatus } from "@/v4/server/providers-status";
import { parseProviderFields, providerPutBody } from "@/v4/server/schemas";
import { requireAdminMutation, requireAdminSession } from "@/v4/server/rbac";
import { readSettings, writeSettings } from "@/v4/server/settings";
import { publishEvent } from "@/v4/runtime/bus";
import { CAST } from "@/v4/contracts";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const gate = await requireAdminSession(request);
  if (!gate.ok) return gate.response;
  const providers = await listProviderPublicStatus();
  return Response.json(providers, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  const gate = await requireAdminMutation(request);
  if (!gate.ok) return gate.response;

  if (!getMasterKey() && process.env.NODE_ENV === "production") {
    return apiError("misconfigured", "Vault key missing", 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("bad_body", "Invalid JSON", 400);
  }
  const parsed = providerPutBody.safeParse(body);
  if (!parsed.success) return apiError("validation", "Invalid provider payload", 400);

  const id = parsed.data.id as ProviderId;
  let fields: ReturnType<typeof parseProviderFields>;
  try {
    fields = parseProviderFields(id, parsed.data.fields);
  } catch {
    return apiError("validation", "Invalid provider fields", 400);
  }

  const settings = readSettings();
  if (settings.mode === "live" && process.env.NODE_ENV === "production" && !process.env.ADMIN_MASTER_KEY?.trim()) {
    return apiError("misconfigured", "Live mode requires ADMIN_MASTER_KEY", 403);
  }

  try {
    encryptProviderConfig(id, fields as never);
  } catch (e) {
    if (e instanceof Error && e.message === "vault_key_missing") {
      return apiError("misconfigured", "Vault key missing", 503);
    }
    return apiError("vault", "Could not store secret", 500);
  }

  publishEvent({
    type: "provider.updated",
    source: "admin",
    elderId: CAST.elder.id,
    payload: { providerId: id },
  });

  const status = (await listProviderPublicStatus()).find((p) => p.id === id)!;
  return Response.json(status, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  const gate = await requireAdminMutation(request);
  if (!gate.ok) return gate.response;
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return apiError("validation", "Missing id", 400);
  deleteProviderConfig(id as ProviderId);
  writeSettings(readSettings());
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}