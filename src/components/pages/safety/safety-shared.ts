type NavItem = { href: string; label: string; current?: boolean };

export const SAFETY_NAV: NavItem[] = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#video-companion", label: "Video Companion" },
  { href: "/safety", label: "Safety", current: true },
  { href: "/#families", label: "For families" },
  { href: "/#physio", label: "Physio programs" },
];

export function safetyFocusRing(className = "") {
  return `sahara-btn focus-visible:outline-none focus-visible:shadow-focus ${className}`.trim();
}

/** Median interrupt from recent replay harness runs; product budget stays under 300 ms. */
export const STOP_MEDIAN_MS = 210;
export const STOP_BUDGET_MS = 300;