type NavItem = { href: string; label: string; current?: boolean };

export const SAFETY_NAV: NavItem[] = [
  { href: "/app/video-call", label: "Live Coach" },
  { href: "/family/whatsapp", label: "Family Updates" },
  { href: "/safety", label: "Safety", current: true },
];

export function safetyFocusRing(className = "") {
  return `sahara-btn focus-visible:outline-none focus-visible:shadow-focus ${className}`.trim();
}

/** Median interrupt from recent replay harness runs; product budget stays under 300 ms. */
export const STOP_MEDIAN_MS = 210;
export const STOP_BUDGET_MS = 300;