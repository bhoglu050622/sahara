import { withAuth } from "@/lib/server/with-auth";
import { getSaharaEnv } from "@/lib/env";
import { getContext } from "@/v3/context";
import { now } from "@/v3/context/now";
import { FIXTURE_NAMES } from "@/v3/context/fixtures";

export const dynamic = "force-dynamic";

async function handleGET(req: Request) {
  const u = new URL(req.url);
  const elderId = u.searchParams.get("elderId");
  if (!elderId) return Response.json({ error: "elderId required" }, { status: 400 });
  const date = u.searchParams.get("date") ?? now().toISOString().slice(0, 10);
  const fixture = u.searchParams.get("fixture");
  const fixtureName =
    getSaharaEnv().mode === "demo" && fixture && (FIXTURE_NAMES as readonly string[]).includes(fixture)
      ? fixture
      : undefined;
  const snapshot = await getContext(elderId, date, { fixtureName });
  return Response.json(snapshot);
}

export const GET = withAuth(handleGET);