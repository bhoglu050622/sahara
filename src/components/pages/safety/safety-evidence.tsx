"use client";

import { useI18n } from "@/components/i18n-provider";
import { Reveal } from "@/components/ui/motion-primitives";
import {
  allPublishedMisses,
  buildEvalDisplayRows,
  formatEvalGeneratedAtIst,
  type SafetyEvalDisplayRow,
  type SafetyEvalReport,
} from "@/lib/safety-eval-report";
import { callLocaleOptions } from "@/lib/content/call-locales";
import { isLatinMarketingUi } from "@/lib/i18n";

function localeLabel(id: string, uiLocale: import("@/lib/i18n").UiLocale): string {
  const opt = callLocaleOptions({ simulator: true }).find((o) => o.id === id);
  if (!opt) return id;
  return isLatinMarketingUi(uiLocale) ? opt.en : opt.native;
}

function EvalTable({
  rows,
  setSize,
  generatedAt,
  uiLocale,
}: {
  rows: SafetyEvalDisplayRow[];
  setSize: number;
  generatedAt: string;
  uiLocale: import("@/lib/i18n").UiLocale;
}) {
  const { t } = useI18n();
  const lastRun = formatEvalGeneratedAtIst(generatedAt, uiLocale);
  return (
    <div className="mt-6 min-w-0">
      <p className="text-body text-ink-2">
        <span data-testid="safety-eval-set-size">
          {t("safety.evalSetSize")}: <strong className="text-ink">{setSize}</strong>
        </span>
        {" · "}
        <span data-testid="safety-eval-generated-at">
          {t("safety.evalLastRun")}: <strong className="font-mono text-ink">{lastRun}</strong> IST
        </span>
      </p>
      <EvalScrollTable rows={rows} uiLocale={uiLocale} />
    </div>
  );
}

function EvalScrollTable({
  rows,
  uiLocale,
}: {
  rows: SafetyEvalDisplayRow[];
  uiLocale: import("@/lib/i18n").UiLocale;
}) {
  const { t } = useI18n();
  return (
    <div className="mt-4 max-w-full overflow-x-auto rounded-tile border border-rule">
      <table className="w-full min-w-0 border-collapse text-left text-small sm:min-w-[36rem]" data-testid="safety-eval-table">
        <thead>
          <tr className="border-b border-rule bg-paper-2/60">
            <th className="px-3 py-3 font-semibold text-ink">{t("safety.evalColLocale")}</th>
            <th className="px-3 py-3 font-semibold text-ink">{t("safety.evalColN")}</th>
            <th className="px-3 py-3 font-semibold text-ink">{t("safety.evalColRecall")}</th>
            <th className="px-3 py-3 font-semibold text-ink">{t("safety.evalColFalseStop")}</th>
            <th className="px-3 py-3 font-semibold text-ink">{t("safety.evalColStatus")}</th>
            <th className="hidden px-3 py-3 font-semibold text-ink sm:table-cell">{t("safety.evalColLastRun")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.locale}
              data-testid={`safety-eval-row-${row.locale}`}
              data-n={row.n}
              data-recall={row.recallLabel}
              data-false-stop={row.falseStopLabel}
              data-status={row.status}
              data-last-run={row.lastRunIst}
              className="border-b border-rule/80"
            >
              <td className="px-3 py-3 font-medium">{localeLabel(row.locale, uiLocale)}</td>
              <td className="px-3 py-3 tabular-nums">{row.n}</td>
              <td className="px-3 py-3 tabular-nums">{row.recallLabel}</td>
              <td className="px-3 py-3 tabular-nums">{row.falseStopLabel}</td>
              <td className="px-3 py-3">
                <span
                  className={
                    row.status === "pass"
                      ? "rounded-xs bg-neem-50 px-2 py-0.5 font-mono text-caption font-semibold text-neem-800"
                      : "rounded-xs bg-laal-50 px-2 py-0.5 font-mono text-caption font-semibold text-laal-ink"
                  }
                >
                  {row.status === "pass" ? t("safety.evalStatusPass") : t("safety.evalStatusFail")}
                </span>
              </td>
              <td className="hidden px-3 py-3 font-mono text-caption text-ink-3 sm:table-cell">{row.lastRunIst}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MissesList({ report }: { report: SafetyEvalReport }) {
  const { t, locale: uiLocale } = useI18n();
  const misses = allPublishedMisses(report);
  if (misses.length === 0) {
    return (
      <p className="text-body text-ink-2" data-testid="safety-eval-misses-none">
        {t("safety.missesNone")}
      </p>
    );
  }
  return (
    <ul className="divide-y divide-rule border-t border-rule text-body" data-testid="safety-eval-misses">
      {misses.map((m, i) => (
        <li key={`${m.locale}-${i}`} className="py-4">
          <span className="text-caption font-medium text-ink-3">{localeLabel(m.locale, uiLocale)}</span>
          <p className="mt-1 font-medium text-ink">{m.utterance}</p>
        </li>
      ))}
    </ul>
  );
}

export function SafetyEvidence({ report }: { report: SafetyEvalReport }) {
  const { t, locale } = useI18n();
  const rows = buildEvalDisplayRows(report, locale);

  return (
    <section id="evidence" className="border-t border-rule px-4 py-16 sm:px-6 md:py-24">
      <div className="mx-auto max-w-[1240px] min-w-0">
        <Reveal className="mb-8 max-w-2xl">
          <h2 className="font-display text-h2 font-semibold tracking-[-0.02em] text-balance">{t("safety.evalTitle")}</h2>
          <p className="mt-3 text-body text-ink-2">
            Red-flag phrase matching run locally with the same matcher as live calls. Thresholds per language are checked
            on every run — we publish misses verbatim.
          </p>
        </Reveal>
        <Reveal>
          <EvalTable rows={rows} setSize={report.setSize} generatedAt={report.generatedAt} uiLocale={locale} />
        </Reveal>
        <Reveal className="mt-12">
          <h3 className="font-display text-h3 font-semibold text-ink">{t("safety.missesTitle")}</h3>
          <p className="mt-2 max-w-3xl text-body text-ink-2">{t("safety.missesSub")}</p>
          <div className="mt-4 rounded-card border border-rule bg-sheet p-6">
            <MissesList report={report} />
          </div>
        </Reveal>
      </div>
    </section>
  );
}