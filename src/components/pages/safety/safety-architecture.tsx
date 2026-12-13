import { Hand, ShieldCheck, VideoOff } from "lucide-react";
import { ST } from "@/components/pages/landing/shared";

/** Regional stop / pain words that trip the deterministic cut (no model in the loop). */
const TRIGGERS = [
  "ruko",
  "bahut dard",
  "nillu",
  "vali",
  "aagu",
  "noppi",
  "thamba",
  "dukhta",
  "stop",
] as const;

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"] as const;

const eyebrow = `${ST.mono} text-[13px] font-medium uppercase leading-[18px] tracking-[1px]`;
const cardTitle = `${ST.serif} text-[26px] font-semibold leading-[34px] ${ST.ink}`;
const body = `text-[15px] leading-6 ${ST.grey}`;

/** The three Stitch architecture cards: deterministic cut, keypad phones, zero stored video. */
export function SafetyArchitecture() {
  return (
    <section aria-label="Safety architecture" className="px-4 pb-14 sm:px-8 md:pb-20">
      <div className="mx-auto grid max-w-[1280px] min-w-0 grid-cols-1 gap-5 md:gap-6 lg:grid-cols-3">
        <DeterministicCutCard />
        <KeypadCard />
        <ZeroVideoCard />
      </div>
    </section>
  );
}

function DeterministicCutCard() {
  return (
    <article
      data-testid="safety-card-deterministic"
      className={`${ST.card} ${ST.shadow} flex min-w-0 flex-col justify-between gap-6 p-6 md:p-7`}
    >
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <span className={`${eyebrow} text-[var(--st-crimson,#C62828)]`}>&lt;50 ms cut</span>
          <span
            className={`${ST.mono} flex size-10 items-center justify-center rounded-full bg-[var(--st-crimson-soft,#FDECEC)] text-[17px] font-semibold text-[var(--st-crimson,#C62828)]`}
            aria-hidden
          >
            9
          </span>
        </div>
        <h2 className={cardTitle}>&lt;50 ms Deterministic Safety Cut</h2>
        <p className={body}>
          Pressing key 9, tapping Stop, or saying any regional pain word bypasses the AI model completely — audio goes
          silent and Rohit is notified immediately.
        </p>
      </div>
      <div className="flex flex-col gap-4">
        <ul aria-label="Spoken stop and pain triggers" className="flex flex-wrap gap-2">
          {TRIGGERS.map((t) => (
            <li
              key={t}
              className={`${ST.mono} rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] px-3 py-1.5 text-[14px] font-medium leading-5 ${ST.ink}`}
            >
              {t}
            </li>
          ))}
        </ul>
        {/* Visual only — the live control lives in the call screen and the "Try stop signal" card below. */}
        <div
          role="img"
          aria-label="Stop / Pain (9) button, shown on every session screen"
          className="flex min-h-16 items-center justify-center gap-2.5 rounded-full bg-[var(--st-crimson,#C62828)] px-6 text-[17px] font-semibold text-white"
        >
          <Hand className="size-6 shrink-0" aria-hidden />
          <span>Stop / Pain (9)</span>
        </div>
      </div>
    </article>
  );
}

function KeypadCard() {
  return (
    <article
      data-testid="safety-card-keypad"
      className={`${ST.card} ${ST.shadow} flex min-w-0 flex-col justify-between gap-6 p-6 md:p-7`}
    >
      <div className="flex flex-col gap-3">
        <span className={`${eyebrow} text-[var(--st-terracotta-deep,#B34120)]`}>No app required</span>
        <h2 className={cardTitle}>Works on Any Keypad Phone</h2>
        <p className={body}>
          Sahara calls Papa ji&apos;s regular phone every morning at 7:15 AM IST. Pressing key 9 at any moment
          triggers an instant pause.
        </p>
      </div>
      <KeypadPhone />
    </article>
  );
}

/** Pure-CSS keypad phone with key 9 in crimson. */
function KeypadPhone() {
  return (
    <div className="flex justify-center rounded-[16px] bg-[var(--st-stone,#F2ECE3)] px-4 py-6">
      <div
        role="img"
        aria-label="Keypad phone on a Sahara morning call with key 9 highlighted in crimson"
        className="w-[176px] rounded-[26px] border-2 border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] px-4 pb-5 pt-3"
      >
        <div className="mx-auto h-1 w-9 rounded-full bg-[var(--st-sand,#E6DDD2)]" aria-hidden />
        <div className="mt-3 rounded-[10px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-stone,#F2ECE3)] px-3 py-2.5 text-left">
          <p className={`flex items-center gap-1.5 text-[12px] font-semibold leading-4 ${ST.ink}`}>
            <span className="size-2 rounded-full bg-[var(--st-sage,#2E7D5B)]" aria-hidden />
            Sahara call
          </p>
          <p className={`${ST.mono} mt-1 text-[11px] leading-4 ${ST.grey}`}>07:15 AM · Active</p>
          <p className="mt-0.5 text-[11px] font-semibold leading-4 text-[var(--st-crimson,#C62828)]">Press 9 to stop</p>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2" aria-hidden>
          {KEYS.map((k) => (
            <span
              key={k}
              className={`${ST.mono} flex h-7 items-center justify-center rounded-[8px] text-[13px] ${
                k === "9"
                  ? "bg-[var(--st-crimson,#C62828)] font-bold text-white shadow-[0_0_0_3px_var(--st-crimson-soft,#FDECEC)]"
                  : "border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] text-[var(--st-ink,#1A1917)]"
              }`}
            >
              {k}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function ZeroVideoCard() {
  const rows = [
    { Icon: VideoOff, title: "0 bytes of video saved", sub: "Processed live, discarded immediately" },
    { Icon: ShieldCheck, title: "Only summaries shared", sub: "Text-only WhatsApp updates to Rohit" },
  ] as const;
  return (
    <article
      data-testid="safety-card-video"
      className={`${ST.card} ${ST.shadow} flex min-w-0 flex-col justify-between gap-6 p-6 md:p-7`}
    >
      <div className="flex flex-col gap-3">
        <span className={`${eyebrow} text-[var(--st-sage,#2E7D5B)]`}>Ephemeral only</span>
        <h2 className={cardTitle}>Zero Stored Video</h2>
        <p className={body}>Short frames go to Gemini during the call — nothing is saved.</p>
      </div>
      <ul className="flex flex-col gap-3">
        {rows.map(({ Icon, title, sub }) => (
          <li
            key={title}
            className="flex min-w-0 items-center gap-3 rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-alabaster,#FAF7F2)] p-4"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--st-sage-soft,#E7F4EE)] text-[var(--st-sage,#2E7D5B)]">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className={`text-[15px] font-semibold leading-5 ${ST.ink}`}>{title}</span>
              <span className={`text-[13px] leading-[18px] ${ST.grey}`}>{sub}</span>
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}
