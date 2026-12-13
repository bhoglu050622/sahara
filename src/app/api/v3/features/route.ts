import { getP3FeaturesCached } from "@/v3/core/p3-features";

export const dynamic = "force-dynamic";

export async function GET() {
  const body = getP3FeaturesCached();
  return Response.json(body, {
    headers: { "Cache-Control": "public, max-age=5" },
  });
}