"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Loader2, MoreVertical, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WhatsAppBubble } from "@/components/whatsapp-bubble";
import { dateKey, formatDayLabel } from "@/lib/dates";
import { useAppState } from "@/lib/client/use-app-state";
import { cn } from "@/lib/utils";
import { formatPhone } from "@/lib/validation";
import { ProviderEventLogPanel } from "@/components/provider-event-log";
import { latestAlertMessage } from "@/lib/messages";

type Filter = "all" | "alert";

export function WhatsAppInbox() {
  const { data, loading, error, refresh } = useAppState();
  const [filter, setFilter] = useState<Filter>("all");
  const endRef = useRef<HTMLDivElement>(null);

  const grouped = useMemo(() => {
    if (!data) return [];
    const msgs = [...data.messages]
      .filter((m) => filter === "all" || m.kind === "alert")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const groups: { day: string; items: typeof msgs }[] = [];
    for (const m of msgs) {
      const day = dateKey(new Date(m.createdAt));
      if (groups.at(-1)?.day !== day) groups.push({ day, items: [] });
      groups.at(-1)!.items.push(m);
    }
    return groups;
  }, [data, filter]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [grouped]);

  if (loading) {
    return (
      <div className="grid min-h-[40vh] place-items-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label="Loading" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Could not load messages</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="h-11 px-4 text-base" onClick={() => refresh()}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  const wa = data.providers.find((p) => p.kind === "whatsapp");
  const today = dateKey();
  const alertCount = data.messages.filter((m) => m.kind === "alert").length;
  const latestUrgent = latestAlertMessage(data.messages);
  const openAlert = data.alerts.find((a) => !a.acknowledged && a.severity === "urgent");

  const familyQuickReply = async (alertId?: string, sessionId?: string | null) => {
    await fetch("/api/messages/reply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alertId, sessionId, body: "Main abhi call kar raha hoon" }),
    });
    refresh();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,440px)_1fr]">
      <section className="mx-auto w-full max-w-[440px] overflow-hidden rounded-[2rem] border-[10px] border-stone-900 shadow-2xl" aria-label="WhatsApp chat">
        <header className="flex items-center gap-3 bg-whatsapp-dark px-3 py-3 text-white">
          <ArrowLeft className="size-5 opacity-80" aria-hidden />
          <span className="grid size-10 place-items-center rounded-full bg-orange-500 text-lg font-bold">स</span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-semibold">Sahara · {data.elder.salutation} updates</p>
            <p className="truncate text-xs text-white/75">
              to {data.elder.familyName} · {formatPhone(data.elder.familyWhatsapp)}
            </p>
          </div>
          <MoreVertical className="size-5 opacity-80" aria-hidden />
        </header>
        <div className="h-[600px] overflow-y-auto bg-whatsapp-bg px-3 py-3">
          <p className="mx-auto mb-3 flex max-w-xs items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs text-amber-900">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            {wa?.demo ? "Simulated WhatsApp — no keys set, nothing leaves this machine." : `Live: messages are sent via ${wa?.provider}.`}
          </p>
          {grouped.length === 0 && <p className="py-10 text-center text-stone-600">No messages yet. Finish a call to send the first update.</p>}
          {grouped.map((g) => (
            <div key={g.day} className="space-y-2">
              <p className="sticky top-0 z-10 mx-auto my-3 w-fit rounded-lg bg-white/90 px-3 py-1 text-xs font-medium text-stone-600 shadow-sm">
                {g.day === today ? "Today · आज" : formatDayLabel(g.day)}
              </p>
              {g.items.map((m) => (
                <WhatsAppBubble
                  key={m.id}
                  message={m}
                  compact
                  onQuickReply={
                    m.kind === "alert" && m.id === latestUrgent?.id && openAlert
                      ? () => void familyQuickReply(openAlert.id, m.sessionId)
                      : undefined
                  }
                />
              ))}
            </div>
          ))}
          <div ref={endRef} />
        </div>
      </section>

      <section className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Outbox · भेजे गए संदेश</CardTitle>
            <CardDescription className="text-base">
              Every call ends with a short Hinglish update to family. Safety stops send a separate urgent alert first.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter messages">
              {(
                [
                  ["all", `All · सभी (${data.messages.length})`],
                  ["alert", `Urgent · ज़रूरी (${alertCount})`],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  role="tab"
                  aria-selected={filter === value}
                  onClick={() => setFilter(value)}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-semibold ring-1",
                    filter === value ? "bg-whatsapp-dark text-white ring-whatsapp-dark" : "bg-card ring-border hover:bg-muted",
                  )}
                >
                  {label}
                </button>
              ))}
              <Button variant="outline" className="ml-auto h-10 px-3" onClick={() => refresh()}>
                <RefreshCw aria-hidden /> Refresh
              </Button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-muted p-3">
                <dt className="text-muted-foreground">Provider</dt>
                <dd className="text-base font-semibold">{wa?.demo ? "Mock (in-app inbox)" : wa?.provider}</dd>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <dt className="text-muted-foreground">Recipient</dt>
                <dd className="text-base font-semibold">{data.elder.familyName}</dd>
              </div>
            </dl>
            {wa?.demo && (
              <p className="text-sm text-muted-foreground">
                To send for real, set <code className="rounded bg-muted px-1">{wa.envVars.join(", ")}</code> (Twilio) or{" "}
                <code className="rounded bg-muted px-1">META_WHATSAPP_TOKEN, META_WHATSAPP_PHONE_NUMBER_ID</code> (Meta Cloud API) and restart.
                Messages are also printed to the server log.
              </p>
            )}
          </CardContent>
        </Card>
        <ProviderEventLogPanel compact />
      </section>
    </div>
  );
}
