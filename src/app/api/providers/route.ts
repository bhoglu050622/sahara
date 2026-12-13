import { withAdmin } from "@/lib/server/with-auth";
import { providerStatuses } from "@/lib/server/providers";
import { redactProviderStatuses } from "@/lib/server/redact";

export const dynamic = "force-dynamic";

async function handleGET() {
  return Response.json({ providers: redactProviderStatuses(providerStatuses()) });
}

export const GET = withAdmin(handleGET);