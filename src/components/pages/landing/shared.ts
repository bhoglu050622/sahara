export const LANDING_NAV = [
  { href: "/app/video-call", label: "Live Coach" },
  { href: "/reports", label: "Add Parent's Report" },
  { href: "/family/whatsapp", label: "Family Updates" },
  { href: "/safety", label: "Safety" },
] as const;

export function focusRing(className = "") {
  return `sahara-btn st-focus focus-visible:outline-none ${className}`.trim();
}

/* Stitch warm-editorial class recipes. Colours always carry a hex fallback. */
export const ST = {
  page: "bg-[var(--st-alabaster,#FAF7F2)] text-[var(--st-ink,#1A1917)] font-[family-name:var(--st-font-sans,Poppins,sans-serif)]",
  serif: "font-[family-name:var(--st-font-serif,'Playfair_Display',Georgia,serif)]",
  sans: "font-[family-name:var(--st-font-sans,Poppins,sans-serif)]",
  mono: "font-[family-name:var(--st-font-mono,'Spline_Sans_Mono',monospace)]",
  indic: "font-[family-name:var(--st-font-indic,Poppins,sans-serif)]",
  card: "rounded-[24px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)]",
  cardMd: "rounded-[16px] border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)]",
  shadow: "shadow-[0_12px_32px_-8px_rgba(26,25,23,0.08)]",
  ink: "text-[var(--st-ink,#1A1917)]",
  grey: "text-[var(--st-grey,#5E5850)]",
  /** Charcoal on terracotta = 4.66:1 (AA); hover deepens with white text (5.69:1). */
  primaryBtn:
    "inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-[var(--st-terracotta,#D95D39)] px-7 py-3.5 text-[15px] font-semibold leading-5 tracking-[0.1px] text-[var(--st-ink,#1A1917)] transition-colors duration-150 ease-out hover:bg-[var(--st-terracotta-deep,#B34120)] hover:text-white",
  secondaryBtn:
    "inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-[var(--st-sand,#E6DDD2)] bg-[var(--st-card,#FFFFFF)] px-7 py-3.5 text-[15px] font-semibold leading-5 tracking-[0.1px] text-[var(--st-ink,#1A1917)] transition-colors duration-150 ease-out hover:bg-[var(--st-stone,#F2ECE3)]",
} as const;
