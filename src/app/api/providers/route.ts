import { providerStatuses } from "@/lib/server/providers";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ providers: providerStatuses() });
}
