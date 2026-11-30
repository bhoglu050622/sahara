import { withStore } from "@/lib/server/store";
import { providerStatuses } from "@/lib/server/providers";

export const dynamic = "force-dynamic";

async function handleGET() {
  return Response.json({ providers: providerStatuses() });
}

export const GET = withStore(handleGET);
