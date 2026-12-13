import type { ProviderId } from "@/v4/contracts";
import { apiError } from "@/v4/server/errors";
import { testProviderConnection } from "@/v4/server/provider-probe";
import { providerTestBody } from "@/v4/server/schemas";
import { requireAdminMutation } from "@/v4/server/rbac";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const gate = await requireAdminMutation(request);
  if (!gate.ok) return gate.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("bad_body", "Invalid JSON", 400);
  }
  const parsed = providerTestBody.safeParse(body);
  if (!parsed.success) return apiError("validation", "Invalid payload", 400);

  const result = await testProviderConnection(parsed.data.id as ProviderId);
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}