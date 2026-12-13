"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTimeIST } from "@/lib/dates";
import { eventTabs, prettyXml } from "@/lib/event-tabs";
import { eventLabelHi, eventModeHi } from "@/lib/event-labels";
import type { ProviderEvent, ProviderEventKind } from "@/lib/types";
import { useI18n } from "@/components/i18n-provider";
import { useDebug } from "@/lib/debug";

const KINDS: { id: ProviderEventKind | "all"; label: string; labelHi: string }[] = [
  { id: "all", label: "All", labelHi: "सभी" },
  { id: "telephony", label: "Telephony", labelHi: "कॉल" },
  { id: "whatsapp", label: "WhatsApp", labelHi: "WhatsApp" },
  { id: "llm", label: "LLM", labelHi: "LLM" },
];

function formatPayload(body: ProviderEvent["request"]["body"], format: ProviderEvent["request"]["format"]): string {
  if (format === "xml" && typeof body === "string") return body;
  if (typeof body === "string") return body;
  const asJson = JSON.stringify(body, null, 2);
  if (format === "form" && typeof body === "object") {
    const lines = Object.entries(body).map(([k, v]) => {
      const val = String(v);
      if (k === "Twiml" || val.startsWith("<")) return `${k}=\n${val}`;
      return `${k}=${val}`;
    });
    return lines.join("\n\n");
  }
  return asJson;
}

export function ProviderEventLogPanel({
  sessionId,
  compact,
  className,
  limit = 40,
}: {
  sessionId?: string | null;
  compact?: boolean;
  className?: string;
  limit?: number;
}) {
  const { pick, t } = useI18n();
  const debug = useDebug();
  const [events, setEvents] = useState<ProviderEvent[]>([]);
  const [filter, setFilter] = useState<ProviderEventKind | "all">("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [variantTab, setVariantTab] = useState<Record<string, number>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (filter !== "all") params.set("kind", filter);
    if (sessionId) params.set("sessionId", sessionId);
    setLoading(true);
    fetch("/api/state")
      .then((r) => r.json())
      .then((d) => {
        let list: ProviderEvent[] = d.events ?? [];
        if (filter !== "all") list = list.filter((e) => e.kind === filter);
        if (sessionId) list = list.filter((e) => e.sessionId === sessionId);
        setEvents(list.slice(0, limit));
      })
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, [filter, sessionId, limit]);

  useEffect(() => {
    const kick = window.setTimeout(() => void load(), 0);
    const t = window.setInterval(() => void load(), 4000);
    return () => {
      clearTimeout(kick);
      clearInterval(t);
    };
  }, [load]);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  };

  return (
    <div className={cn("min-w-0 rounded-2xl border border-border bg-card shadow-sm", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <p className="text-sm font-semibold">{t("integrations.messagesTitle")}</p>
          {!compact && <p className="text-xs text-muted-foreground">{t("integrations.sub")}</p>}
        </div>
        <div className="flex flex-wrap gap-1">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => setFilter(k.id)}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-medium",
                filter === k.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80",
              )}
            >
              {pick(k.label, k.labelHi)}
            </button>
          ))}
          <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={load}>
            {pick("Refresh", "रिफ़्रेश")}
          </Button>
        </div>
      </div>

      {loading && events.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">{pick("Loading events…", "इवेंट लोड हो रहे हैं…")}</p>
      ) : events.length === 0 ? (
        <div className="space-y-2 p-4 text-sm text-muted-foreground">
          <p>{t("integrations.emptyHint")}</p>
          <p className="rounded-md border border-dashed border-border bg-muted/40 px-3 py-2 text-ink">{t("integrations.emptyExample")}</p>
        </div>
      ) : (
        <ul className={cn("divide-y divide-border", compact ? "max-h-64 overflow-y-auto" : "max-h-[480px] overflow-y-auto")}>
          {events.map((event) => {
            const open = debug && expanded === event.id;
            const tabs = eventTabs(event);
            const tab = Math.min(variantTab[event.id] ?? 0, tabs.length - 1);
            const current = tabs[tab]!;
            const req = current.request;
            const bodyText = formatPayload(req.body, req.format);
            const twiml = typeof req.body === "object" && "Twiml" in req.body ? String((req.body as Record<string, unknown>).Twiml) : null;
            const copyId = `body-${event.id}-${tab}`;
            return (
              <li key={event.id} className="px-4 py-3">
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-3 text-left"
                  disabled={!debug}
                  onClick={() => debug && setExpanded(expanded === event.id ? null : event.id)}
                >
                  <span>
                    <span className="block text-sm font-medium">{pick(event.label, eventLabelHi(event.label))}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{formatTimeIST(event.createdAt)} IST</span>
                      {debug && <span className="rounded bg-muted px-1.5 py-0.5 font-mono">{event.kind}</span>}
                      {debug && event.durationMs != null && <span>{event.durationMs} ms</span>}
                      <span className={event.mode === "mock" ? "text-amber-700" : "text-emerald-700"}>{pick(event.mode, eventModeHi(event.mode))}</span>
                    </span>
                    {event.demoNotice && (
                      <span className="mt-1 block text-xs font-semibold text-amber-800">{pick(event.demoNotice, eventLabelHi(event.demoNotice))}</span>
                    )}
                  </span>
                  {debug ? (open ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />) : null}
                </button>

                {open && debug && (
                  <div className="mt-3 space-y-3 animate-in fade-in slide-in-from-top-1 duration-200">
                    {tabs.length > 1 && (
                      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Provider">
                        {tabs.map((t, i) => (
                          <button
                            key={t.key}
                            type="button"
                            role="tab"
                            aria-selected={tab === i}
                            onClick={() => setVariantTab((s) => ({ ...s, [event.id]: i }))}
                            className={cn(
                              "rounded-lg px-2.5 py-1 text-xs font-medium",
                              tab === i ? "bg-sky-100 text-sky-900 ring-1 ring-sky-300" : "bg-muted hover:bg-muted/70",
                            )}
                          >
                            {t.label}
                            {t.primary && <span className="ml-1 text-sky-700">· default</span>}
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="rounded-xl bg-muted/50 p-3 font-mono text-xs">
                      <p>
                        <span className="font-semibold text-foreground">{req.method}</span> {req.url}
                      </p>
                      <p className="mt-1 text-muted-foreground">Content-Type: {req.contentType}</p>
                      {Object.keys(req.headers).length > 0 && (
                        <pre className="mt-2 whitespace-pre-wrap break-all text-xs text-muted-foreground">
                          {JSON.stringify(req.headers, null, 2)}
                        </pre>
                      )}
                    </div>

                    {event.referenceXml && current.provider === "exotel" && (
                      <div className="rounded-xl border border-dashed border-border p-3">
                        <p className="mb-2 text-xs font-semibold">Reference ExoML (Exotel applet)</p>
                        <pre className="max-h-48 overflow-auto break-all whitespace-pre-wrap text-xs">{prettyXml(event.referenceXml)}</pre>
                      </div>
                    )}

                    {twiml && (
                      <div className="rounded-xl border border-border p-3">
                        <p className="mb-2 text-xs font-semibold">TwiML (what the elder hears)</p>
                        <pre className="max-h-56 overflow-auto break-all whitespace-pre-wrap text-xs">{prettyXml(twiml)}</pre>
                      </div>
                    )}

                    <div className="relative">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="absolute right-2 top-2 h-8 gap-1 text-xs"
                        onClick={() => void copyText(copyId, bodyText)}
                      >
                        {copied === copyId ? <Check className="size-3" /> : <Copy className="size-3" />}
                        Copy payload
                      </Button>
                      <pre className="max-h-64 overflow-auto rounded-xl bg-slate-950 p-3 pt-10 text-xs leading-relaxed break-all whitespace-pre-wrap text-slate-100">
                        {bodyText}
                      </pre>
                    </div>

                    {event.response && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                        <p className="mb-1 text-xs font-semibold">Synthetic / provider response · {event.response.status}</p>
                        <pre className="max-h-32 overflow-auto text-xs">{JSON.stringify(event.response.body, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Floating drawer toggled from the header or call result. */
export function ProviderEventLogDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal aria-label="Provider event log">
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-background shadow-2xl ring-1 ring-border">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="font-semibold">Wire inspector</p>
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-muted" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
        <ProviderEventLogPanel className="border-0 shadow-none" />
      </div>
    </div>
  );
}
