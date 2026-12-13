"use client";
import { isLatinMarketingUi } from "@/lib/i18n";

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

  /** Straight segments between readings (pain is three levels, so no curve between them); a gap breaks the line. */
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
              <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} stroke="#2A2118" strokeOpacity="0.08" />
              <text x={PAD.left - 10} y={y(v) + 5} textAnchor="end" fontSize="14" fill="var(--muted-foreground)">
                {isLatinMarketingUi(locale) ? PAIN_LABEL[level].en : PAIN_LABEL[level].hi}
              </text>
            </g>
          );
        })}
        {points.map((s, i) => (
          <text key={s.id} x={x(i)} y={H - 12} textAnchor="middle" fontSize="13" fill="var(--muted-foreground)">
            {Number(s.date.slice(8))}
          </text>
        ))}
        <path d={path("painBefore")} fill="none" stroke="#B5A898" strokeWidth="2" strokeDasharray="6 6" strokeLinecap="round" />
        <path d={path("painAfter")} fill="none" stroke="#0D7C66" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((s, i) => (
          <g key={`p${s.id}`}>
            {s.painBefore && <circle cx={x(i)} cy={y(score(s.painBefore)!)} r="4" fill="var(--card)" stroke="#B5A898" strokeWidth="2" />}
            {s.painAfter && <circle cx={x(i)} cy={y(score(s.painAfter)!)} r="4.5" fill="#0D7C66" />}
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="w-6 border-t-2 border-dashed border-[#B5A898]" aria-hidden /> {pick("Before session", "कसरत से पहले")}
        </span>
        <span className="flex items-center gap-2">
          <span className="h-[3px] w-6 rounded bg-[#0D7C66]" aria-hidden /> {pick("After session", "कसरत के बाद")}
        </span>
      </figcaption>
    </figure>
  );
}
