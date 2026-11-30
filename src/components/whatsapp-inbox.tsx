"use client";

import { useI18n } from "@/components/i18n-provider";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Loader2, MoreVertical, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { WhatsAppBubble } from "@/components/whatsapp-bubble";
import { dateKey, formatDayLabel } from "@/lib/dates";
import { useAppState } from "@/lib/client/use-app-state";
import { cn } from "@/lib/utils";
import { formatPhone } from "@/lib/validation";
import { latestAlertMessage } from "@/lib/messages";

type Filter = "all" | "alert";

export function WhatsAppInbox() {
  const { t, pick } = useI18n();
  const [replying, setReplying] = useState(false);
  const { data, loading, error, refresh } = useAppState({ pollMs: 5000 });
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

  const messageCount = grouped.reduce((n, g) => n + g.items.length, 0);
  useEffect(() => {
    // Keep the newest message in view inside the chat only (not the page), and only when the
    // number of messages changes, so background refreshes don't yank the reader around.
    const chat = endRef.current?.parentElement;
    if (chat) chat.scrollTop = chat.scrollHeight;
  }, [messageCount, filter]);

  if (loading) {
    return (
      <div className="grid min-h-[40vh] place-items-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label={pick("Loading", "लोड हो रहा है")} />
      </div>
    );
  }
  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{pick("Could not load messages", "संदेश नहीं खुले")}</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="h-11 px-4 text-base" onClick={() => refresh()}>
            {pick("Try again", "फिर कोशिश करें")}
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
    if (replying) return;
    setReplying(true);
    try {
      await fetch("/api/messages/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId, sessionId, body: "Main abhi call kar raha hoon" }),
      });
      await refresh();
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,440px)_1fr]">
      <section className="mx-auto w-full max-w-[440px] overflow-hidden rounded-[2rem] border-[10px] border-stone-900 shadow-2xl" aria-label={pick("WhatsApp chat", "WhatsApp चैट")}>
        <header className="flex items-center gap-3 bg-whatsapp-dark px-3 py-3 text-white">
          <ArrowLeft className="size-5 opacity-80" aria-hidden />
          <span className="grid size-10 place-items-center rounded-full bg-[#0D7C66] font-[family-name:var(--font-mukta)] text-lg font-semibold">स</span>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-semibold">{pick(`Sahara · ${data.elder.salutation} updates`, `सहारा · ${data.elder.salutation} की जानकारी`)}</p>
            <p className="truncate text-xs text-white/75">
              {pick("to", "प्राप्तकर्ता")} {data.elder.familyName} · {formatPhone(data.elder.familyWhatsapp)}
            </p>
          </div>
          <MoreVertical className="size-5 opacity-80" aria-hidden />
        </header>
        <div className="h-[600px] overflow-y-auto bg-whatsapp-bg px-3 py-3">
          <p className="mx-auto mb-3 flex max-w-xs items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs text-amber-900">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            {wa?.demo
              ? pick("Simulated WhatsApp — no keys set, nothing leaves this machine.", "सिम्युलेटेड WhatsApp — कोई key सेट नहीं, कुछ भी बाहर नहीं जाता।")
              : pick(`Live: messages are sent via ${wa?.provider}.`, `लाइव: संदेश ${wa?.provider} से भेजे जाते हैं।`)}
          </p>
          {grouped.length === 0 && (
            <p className="py-10 text-center text-stone-600">
              {pick("No messages yet. Finish a call to send the first update.", "अभी कोई संदेश नहीं। पहली कॉल के बाद यहाँ जानकारी आएगी।")}
            </p>
          )}
          {grouped.map((g) => (
            <div key={g.day} className="space-y-2">
              <p className="sticky top-0 z-10 mx-auto my-3 w-fit rounded-lg bg-white/90 px-3 py-1 text-xs font-medium text-stone-600 shadow-sm">
                {g.day === today ? pick("Today", "आज") : formatDayLabel(g.day)}
              </p>
              {g.items.map((m) => (
                <WhatsAppBubble
                  key={m.id}
                  message={m}
                  compact
                  replying={replying}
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
            <CardTitle className="text-xl">{pick("Outbox", "भेजे गए संदेश")}</CardTitle>
            <CardDescription className="text-base">
              {pick(
                "Every call ends with a short Hinglish update to family. A safety stop sends a separate urgent alert first, with a one-tap reply.",
                "हर कॉल के बाद परिवार को छोटा सा हिंग्लिश अपडेट जाता है। सुरक्षा रोक होने पर पहले अलग से ज़रूरी अलर्ट जाता है, जिसका एक टैप में जवाब दिया जा सकता है।",
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label={pick("Filter messages", "संदेश छाँटें")}>
              {(
                [
                  ["all", `${t("whatsapp.all")} (${data.messages.length})`],
                  ["alert", `${t("whatsapp.alerts")} (${alertCount})`],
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
                <RefreshCw aria-hidden /> {pick("Refresh", "रिफ़्रेश")}
              </Button>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-muted p-3">
                <dt className="text-muted-foreground">{pick("Provider", "सेवा")}</dt>
                <dd className="text-base font-semibold">{wa?.demo ? pick("Sandbox (key not set)", "सैंडबॉक्स (key सेट नहीं)") : wa?.provider}</dd>
              </div>
              <div className="rounded-xl bg-muted p-3">
                <dt className="text-muted-foreground">{pick("Recipient", "प्राप्तकर्ता")}</dt>
                <dd className="text-base font-semibold">{data.elder.familyName}</dd>
              </div>
            </dl>
            {wa?.demo && (
              <p className="text-sm text-muted-foreground">
                {pick("To send for real, set ", "असल में भेजने के लिए ")}
                <code className="rounded bg-muted px-1">{wa.envVars.join(", ")}</code> (Twilio) {pick("or", "या")}{" "}
                <code className="rounded bg-muted px-1">META_WHATSAPP_TOKEN, META_WHATSAPP_PHONE_NUMBER_ID</code> (Meta Cloud API){" "}
                {pick("and restart. Messages are also printed to the server log.", "सेट करके रीस्टार्ट करें। संदेश सर्वर लॉग में भी छपते हैं।")}
              </p>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
