import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { linkedEldersForFamily } from "@/lib/server/elders";
import { providerStatuses } from "@/lib/server/providers";
import { activeConsent } from "@/lib/server/consent";
import { readStore } from "@/lib/server/store";
import { redactProviderEvent } from "@/lib/server/redact";

export const dynamic = "force-dynamic";

/** Scoped state for elder or family dashboards and call UI. */
async function handleGET(_request: Request, auth: AuthContext) {
  const data = readStore();
  const elder = auth.elder;
  const elderIds = auth.elderIds;
  const byNewest = <T extends { createdAt?: string; startedAt?: string }>(a: T, b: T) =>
    (b.startedAt ?? b.createdAt ?? "").localeCompare(a.startedAt ?? a.createdAt ?? "");

  const sessions = data.sessions.filter((s) => elderIds.includes(s.elderId)).sort(byNewest);
  const messages = data.messages.filter((m) => elderIds.includes(m.elderId)).sort(byNewest);
  const alerts = data.alerts.filter((a) => elderIds.includes(a.elderId)).sort(byNewest);

  const consent = elder ? activeConsent(elder.id, data.consents ?? []) : null;

  return Response.json({
    user: auth.user,
    elder,
    consent,
    linkedElders: auth.user.role === "family" ? linkedEldersForFamily(data, auth.user.id) : elder ? [elder] : [],
    seededAt: data.seededAt,
    sessions,
    messages,
    alerts,
    events: [...(data.events ?? [])]
      .filter((e) => !e.sessionId || sessions.some((s) => s.id === e.sessionId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50)
      .map(redactProviderEvent),
    providers: providerStatuses(),
    inviteCode:
      auth.user.role === "elder" && elder ? (data.invites.find((i) => i.elderId === elder.id)?.code ?? null) : null,
  });
}

export const GET = withAuth(handleGET, { elderScope: true });