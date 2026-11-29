import { providerStatuses } from "@/lib/server/providers";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Everything the dashboard, inbox and home screen need, in one round trip. */
export async function GET() {
  const data = readStore();
  const byNewest = <T extends { createdAt?: string; startedAt?: string }>(a: T, b: T) =>
    (b.startedAt ?? b.createdAt ?? "").localeCompare(a.startedAt ?? a.createdAt ?? "");
  return Response.json({
    elder: data.elder,
    seededAt: data.seededAt,
    sessions: [...data.sessions].sort(byNewest),
    messages: [...data.messages].sort(byNewest),
    alerts: [...data.alerts].sort(byNewest),
    events: [...(data.events ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50),
    providers: providerStatuses(),
  });
}
