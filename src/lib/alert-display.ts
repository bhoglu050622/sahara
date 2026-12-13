import { alertDisplayReason } from "@/lib/summary";

const STOP_PREFIXES = [/^Safety stop:\s*/i, /^सुरक्षा रोक:\s*/, /^ਸੁਰੱਖਿਆ ਰੋਕ:\s*/] as const;

export function stripAlertReasonPrefix(reason: string): string {
  for (const re of STOP_PREFIXES) {
    if (re.test(reason)) return reason.replace(re, "");
  }
  return reason;
}

type Alertish = {
  reason: string;
  code?: string;
  params?: Record<string, string>;
};

/** Single visible title for /family alert cards — no duplicated “सुरक्षा रोक” prefix. */
export function buildAlertListTitle(
  alert: Alertish,
  msgLocale: string,
  severity: "urgent" | "note",
  labels: { urgent: string; note: string },
): string {
  const core = stripAlertReasonPrefix(alertDisplayReason(alert, msgLocale));
  const prefix = severity === "urgent" ? labels.urgent : labels.note;
  return `${prefix}: ${core}`;
}