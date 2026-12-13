import { withAdmin } from "@/lib/server/with-auth";
import { readStore } from "@/lib/server/store";
import type { ProviderEventKind } from "@/lib/types";
import { redactProviderEvent } from "@/lib/server/redact";

export const dynamic = "force-dynamic";

/** Recent provider wire events (telephony, WhatsApp, LLM) for the demo inspector. */
async function handleGET(request: Request) {
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("kind") as ProviderEventKind | null;
  const sessionId = searchParams.get("sessionId");
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 30));
  let events = [...(readStore().events ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (kind === "telephony" || kind === "whatsapp" || kind === "llm") events = events.filter((e) => e.kind === kind);
  if (sessionId) events = events.filter((e) => e.sessionId === sessionId);
  return Response.json({ events: events.slice(0, limit).map(redactProviderEvent) });
}

export const GET = withAdmin(handleGET);