export const LANDING_NAV = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#video-companion", label: "Video Companion" },
  { href: "#safety", label: "Safety" },
  { href: "#families", label: "For families" },
  { href: "#physio", label: "Physio programs" },
] as const;

export function focusRing(className = "") {
  return `sahara-btn focus-visible:outline-none focus-visible:shadow-focus ${className}`.trim();
}
