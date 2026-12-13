"use client";

import { useEffect, useState } from "react";

const LINKS = [
  { id: "profile", label: "Rohit" },
  { id: "papa-ji", label: "Papa ji" },
  { id: "safety", label: "Safety" },
  { id: "notifications", label: "Alerts" },
  { id: "privacy", label: "Privacy" },
  { id: "care-team", label: "Care team" },
] as const;

export function SettingsSubnav() {
  const [active, setActive] = useState<string>(LINKS[0].id);

  useEffect(() => {
    const ids = LINKS.map((l) => l.id);
    const nodes = ids
      .map((id) => document.getElementById(id))
      .filter((n): n is HTMLElement => Boolean(n));
    if (!nodes.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) setActive(visible.target.id);
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.25, 0.5] },
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  return (
    <nav aria-label="Settings sections" className="min-w-0">
      <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {LINKS.map((link) => {
          const isActive = active === link.id;
          return (
            <li key={link.id} className="shrink-0 lg:shrink">
              <a
                href={`#${link.id}`}
                className={`flex min-h-11 min-w-11 items-center rounded-tile border px-4 py-2 text-caption font-bold transition-colors focus-visible:outline-none focus-visible:shadow-focus lg:w-full lg:text-body ${
                  isActive
                    ? "border-terracotta/25 bg-terracotta-50 text-terracotta-dark"
                    : "border-transparent bg-sheet text-ink-2 hover:border-rule hover:bg-paper-2 hover:text-ink"
                }`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => setActive(link.id)}
              >
                {link.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}