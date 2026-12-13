import { getModeStatus } from "@/v4/runtime/mode";
import { listProviderPublicStatus } from "@/v4/server/providers-status";

export const dynamic = "force-dynamic";

export async function GET() {
  const [mode, providers] = await Promise.all([getModeStatus(), listProviderPublicStatus()]);
  return Response.json(
    { ...mode, providerStatus: providers },
    { headers: { "Cache-Control": "no-store" } },
  );
}