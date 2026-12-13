"use client";

import type { Alert } from "@/lib/types";
import { buildEscalationTimelineRows } from "@/lib/escalation-display";
import { useI18n } from "@/components/i18n-provider";

export function EscalationTimeline({ alert }: { alert: Alert }) {
  const { pick } = useI18n();
  const rows = buildEscalationTimelineRows(alert);
  if (!rows.length) return null;

  return (
    <div className="mt-3 space-y-2 border-t border-black/10 pt-3" data-testid="escalation-timeline">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {pick("Escalation ladder", "एस्केलेशन क्रम")}
      </p>
      <ol className="space-y-2 text-sm">
        {rows.map((row) => (
          <li key={`${row.executedAt}-${row.label}`} className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
            <span className="font-medium text-foreground">{row.label}</span>
            <span className="text-muted-foreground" data-testid="escalation-step-time">
              {row.timeIst}
            </span>
            <span className="basis-full text-xs text-muted-foreground sm:order-3">{row.detail}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}