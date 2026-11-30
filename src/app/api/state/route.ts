import { withStore } from "@/lib/server/store";
import { currentUser } from "@/lib/auth/server-user";
import { elderForUser, linkedEldersForFamily } from "@/lib/server/elders";
import { providerStatuses } from "@/lib/server/providers";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

/** Scoped state for elder or family dashboards and call UI. */
async function handleGET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const data = readStore();
  const elderIds =
    user.role === "family"
      ? linkedEldersForFamily(data, user.id).map((e) => e.id)
      : elderForUser(data, user)
        ? [elderForUser(data, user)!.id]
        : [];

  const elder = elderForUser(data, user);
  const byNewest = <T extends { createdAt?: string; startedAt?: string }>(a: T, b: T) =>
    (b.startedAt ?? b.createdAt ?? "").localeCompare(a.startedAt ?? a.createdAt ?? "");

  const sessions = data.sessions.filter((s) => elderIds.includes(s.elderId)).sort(byNewest);
  const messages = data.messages.filter((m) => elderIds.includes(m.elderId)).sort(byNewest);
  const alerts = data.alerts.filter((a) => elderIds.includes(a.elderId)).sort(byNewest);

  return Response.json({
    user,
    elder,
    linkedElders: user.role === "family" ? linkedEldersForFamily(data, user.id) : elder ? [elder] : [],
    seededAt: data.seededAt,
    sessions,
    messages,
    alerts,
    events: [...(data.events ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50),
    providers: providerStatuses(),
    // The elder shares this code with family so they can link from their own phone.
    inviteCode: user.role === "elder" && elder ? (data.invites.find((i) => i.elderId === elder.id)?.code ?? null) : null,
  });
}

export const GET = withStore(handleGET);
