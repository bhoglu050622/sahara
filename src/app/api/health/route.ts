import { withStore } from "@/lib/server/store";
import { providerStatuses } from "@/lib/server/providers";
import { readStore, storageInfo } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handleGET() {
  const data = readStore();
  return Response.json({
    status: "ok",
    service: "sahara",
    time: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    storage: { ...storageInfo(), sessions: data.sessions.length, messages: data.messages.length },
    providers: providerStatuses().map(({ kind, provider, demo }) => ({ kind, provider, demo })),
  });
}

export const GET = withStore(handleGET);
