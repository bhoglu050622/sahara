"use client";

import { useMemo, useState } from "react";
import { type Locale } from "@/lib/content/locales";
import { isLatinMarketingUi, type UiLocale } from "@/lib/i18n";
import { callLocaleOptions } from "@/lib/content/call-locales";
import { probeUtteranceForLocale } from "@/lib/demo/judge-probe-samples";
import { runSafetyProbe } from "@/lib/demo/safety-probe";
import { useDebug } from "@/lib/debug";
import { useI18n } from "@/components/i18n-provider";
import { HowThisWorks } from "@/components/how-this-works";
import { cn } from "@/lib/utils";

function productProbeLine(
  result: ReturnType<typeof runSafetyProbe>,
  t: (key: import("@/lib/i18n").MessageKey) => string,
): string {
  if (!result.match) return t("demo.probeResultNone");
  if (result.match.category === "chest" || result.match.term?.toLowerCase().includes("seene")) {
    return t("call.safetyStopResult");
  }
  const term = result.match.term ?? result.match.category;
  return `${t("call.step.stopped")}: ${result.match.category.replace(/_/g, " ")} (${term})`;
}

function defaultProbeLocale(ui: UiLocale): Locale {
  if (ui === "en-IN" || ui === "hi-Latn" || ui === "pa") return ui;
  return "hi";
}

export function SafetyProbe() {
  const debug = useDebug();
  const { t, locale: uiLocale } = useI18n();
  const latinProbeLabels = isLatinMarketingUi(uiLocale);
  const [locale, setLocale] = useState<Locale>(() => defaultProbeLocale(uiLocale));
  const [text, setText] = useState(() => probeUtteranceForLocale(defaultProbeLocale(uiLocale)));
  const result = useMemo(() => (text.trim() ? runSafetyProbe(text, locale) : null), [text, locale]);

  return (
    <section
      className="rounded-lg border border-border bg-sheet p-4"
      aria-label={t("demo.probeTitle")}
      data-testid="judge-safety-probe"
    >
      <h2 className="text-lg font-semibold text-ink">{t("demo.probeTitle")}</h2>
      <p className="mt-1 text-small text-ink-2">{t("demo.probeIntro")}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,200px)_1fr]">
        <fieldset className="text-small text-ink-2">
          <legend className="mb-1">{t("demo.probeLanguage")}</legend>
          <div
            className="flex max-h-40 flex-wrap gap-1 overflow-y-auto rounded-md border border-border bg-paper p-2"
            data-testid="judge-probe-locale"
          >
            {callLocaleOptions({ simulator: true }).map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={cn(
                  "rounded-md px-2 py-1 text-caption font-semibold",
                  locale === opt.id ? "bg-neem-700 text-sheet" : "bg-paper-2 text-ink hover:bg-paper",
                )}
                onClick={() => {
                  setLocale(opt.id);
                  setText(probeUtteranceForLocale(opt.id));
                }}
              >
                {latinProbeLabels ? opt.en : opt.native}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="text-small text-ink-2">
          {t("demo.probeUtterance")}
          <textarea
            data-testid="judge-probe-text"
            className="mt-1 min-h-[88px] w-full rounded-md border border-border bg-paper px-3 py-2 text-base"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      </div>
      {result ? (
        <p className="mt-4 text-body font-medium text-ink" data-testid="judge-probe-result-plain">
          {productProbeLine(result, t)}
        </p>
      ) : null}
      {debug && result ? (
        <HowThisWorks className="mt-4">
          <dl className="grid gap-1 font-mono text-small" data-testid="judge-probe-result">
            <div>
              <dt className="inline text-ink-2">tier: </dt>
              <dd className="inline text-ink">{result.match ? result.match.tier : "—"}</dd>
            </div>
            <div>
              <dt className="inline text-ink-2">category: </dt>
              <dd className="inline text-ink">{result.match?.category ?? "—"}</dd>
            </div>
            <div>
              <dt className="inline text-ink-2">term: </dt>
              <dd className="inline text-ink">{result.match?.term ?? "—"}</dd>
            </div>
            <div>
              <dt className="inline text-ink-2">latency: </dt>
              <dd className="inline text-ink" data-testid="judge-probe-latency">
                {result.latencyMs}
              </dd>
            </div>
          </dl>
        </HowThisWorks>
      ) : null}
    </section>
  );
}