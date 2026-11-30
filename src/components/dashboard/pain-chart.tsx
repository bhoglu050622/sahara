"use client";

import { PAIN_LABEL } from "@/lib/summary";
import { useI18n } from "@/components/i18n-provider";
import type { PainLevel, SessionRecord } from "@/lib/types";

const W = 640;
const H = 240;
const PAD = { top: 16, right: 20, bottom: 36, left: 118 };

const score = (p: PainLevel | null) => (p ? PAIN_LABEL[p].score : null);

/** Line chart of pain before vs after each session (1 = kam, 2 = thoda, 3 = bahut). */
export function PainChart({ sessions }: { sessions: SessionRecord[] }) {
  const { locale, pick } = useI18n();
  const points = [...sessions]
    .filter((s) => s.painBefore || s.painAfter)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .slice(-14);

  if (points.length < 2) {
    return <p className="py-10 text-center text-muted-foreground">
        {pick("The pain trend appears after two sessions with a pain check.", "दो कॉल में दर्द पूछे जाने के बाद यहाँ रुझान दिखेगा।")}
      </p>;
  }

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - ((v - 1) / 2) * innerH;

  const path = (key: "painBefore" | "painAfter") => {
    let d = "";
    let pen = false;
    points.forEach((s, i) => {
      const v = score(s[key]);
      if (v === null) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
      pen = true;
    });
    return d.trim();
  };

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={pick("Pain before and after each session", "हर कॉल से पहले और बाद का दर्द")}>
        {([1, 2, 3] as const).map((v) => {
          const level = (["low", "medium", "high"] as const)[v - 1];
          return (
            <g key={v}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeDasharray="4 4" />
              <text x={PAD.left - 10} y={y(v) + 5} textAnchor="end" fontSize="14" fill="var(--muted-foreground)">
                {locale === "en" ? PAIN_LABEL[level].en : PAIN_LABEL[level].hi}
              </text>
            </g>
          );
        })}
        {points.map((s, i) => (
          <text key={s.id} x={x(i)} y={H - 12} textAnchor="middle" fontSize="13" fill="var(--muted-foreground)">
            {Number(s.date.slice(8))}
          </text>
        ))}
        <path d={path("painBefore")} fill="none" stroke="var(--chart-1)" strokeWidth="3" strokeDasharray="7 5" strokeLinecap="round" />
        <path d={path("painAfter")} fill="none" stroke="var(--chart-2)" strokeWidth="3.5" strokeLinecap="round" />
        {points.map((s, i) => (
          <g key={`p${s.id}`}>
            {s.painBefore && <circle cx={x(i)} cy={y(score(s.painBefore)!)} r="5" fill="var(--card)" stroke="var(--chart-1)" strokeWidth="2.5" />}
            {s.painAfter && <circle cx={x(i)} cy={y(score(s.painAfter)!)} r="5.5" fill="var(--chart-2)" />}
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-sm">
        <span className="flex items-center gap-2">
          <span className="h-0.5 w-6 border-t-[3px] border-dashed border-[var(--chart-1)]" aria-hidden /> {pick("Before session", "कसरत से पहले")}
        </span>
        <span className="flex items-center gap-2">
          <span className="h-1 w-6 rounded bg-[var(--chart-2)]" aria-hidden /> {pick("After session", "कसरत के बाद")}
        </span>
      </figcaption>
    </figure>
  );
}
