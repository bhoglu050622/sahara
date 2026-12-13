"use client";

import type { Alert } from "@/lib/types";
import { formatDateTimeIST } from "@/lib/dates";
import { buildEscalationTimelineRows } from "@/lib/escalation-display";
import { displayElderQuote } from "@/lib/elder-spoken";
import { useI18n } from "@/components/i18n-provider";
import { isLatinMarketingUi } from "@/lib/i18n";

type AlertTimelineProps = {
  alert: Alert;
  callLocale?: string;
};

/** Urgent alert story: fired → ladder steps → family ack, with the elder's quote. */
export function AlertTimeline({ alert, callLocale }: AlertTimelineProps) {
  const { pick, locale: uiLocale } = useI18n();
  const ladderRows = buildEscalationTimelineRows(alert, uiLocale);
  const quote =
    alert.quote && callLocale ? displayElderQuote(uiLocale, callLocale, alert.quote) : alert.quote;

  return (
    <div className="mt-2 space-y-3" data-testid="alert-timeline">
      <p className="text-xs text-muted-foreground">{formatDateTimeIST(alert.createdAt, uiLocale)}</p>
      {quote ? (
        <blockquote className="border-l-2 border-[#B42318]/30 pl-3 text-sm text-muted-foreground">&ldquo;{quote}&rdquo;</blockquote>
      ) : null}
      {ladderRows.length > 0 && (
        <ol className="space-y-2 border-t border-black/10 pt-3 text-sm" data-testid="escalation-timeline">
          <li className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {isLatinMarketingUi(uiLocale) ? "Escalation ladder" : pick("Escalation ladder", "एस्केलेशन क्रम")}
          </li>
          {ladderRows.map((row) => (
            <li key={`${row.executedAt}-${row.label}`} className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
              <span className="font-medium">{row.label}</span>
              <span className="font-mono text-xs text-muted-foreground" data-testid="escalation-step-time">
                {row.timeIst}
              </span>
              <span className="basis-full text-xs text-muted-foreground sm:order-3">{row.detail}</span>
            </li>
          ))}
        </ol>
      )}
      {alert.acknowledged && alert.ackedAt ? (
        <p className="text-sm font-medium text-[#17603F]" data-testid="alert-ack-time">
          {pick("Acknowledged", "बात कर ली")} · {formatDateTimeIST(alert.ackedAt, uiLocale)}
        </p>
      ) : null}
    </div>
  );
}