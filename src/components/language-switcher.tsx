"use client";

import { useEffect, useRef, useState } from "react";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { REGIONAL_LANGUAGES } from "@/lib/i18n";
import { useI18n } from "./i18n-provider";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  return (
    <div ref={rootRef} className={cn("relative z-50", className)}>
      <div className="hidden items-center rounded-xl border border-[#E8D8C4] bg-white p-0.5 sm:flex" role="group" aria-label={t("lang.menuAria")}>
        <button
          type="button"
          onClick={() => setLocale("hi")}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-semibold transition",
            locale === "hi" ? "bg-[#0D7C66] text-white" : "text-[#5C4A3A] hover:bg-[#F0FAF7]",
          )}
        >
          {t("lang.hindi")}
        </button>
        <span className="px-1 text-[#C4B5A5]">|</span>
        <button
          type="button"
          onClick={() => setLocale("en")}
          className={cn(
            "rounded-lg px-3 py-1.5 text-sm font-semibold transition",
            locale === "en" ? "bg-[#0D7C66] text-white" : "text-[#5C4A3A] hover:bg-[#F0FAF7]",
          )}
        >
          {t("lang.english")}
        </button>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="ml-1 rounded-lg p-1.5 text-[#5C4A3A] hover:bg-[#F0FAF7]"
          aria-expanded={open}
          aria-label={t("lang.menuAria")}
        >
          <Globe className="size-4" aria-hidden />
        </button>
      </div>

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex size-10 items-center justify-center rounded-xl border border-[#E8D8C4] bg-white text-sm font-bold text-[#0D7C66] sm:hidden"
        aria-expanded={open}
        aria-label={t("lang.menuAria")}
      >
        {locale === "hi" ? "अ" : "A"}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-[#E8D8C4] bg-white p-2 shadow-lg"
          role="menu"
        >
          <div className="mb-2 flex gap-1 border-b border-[#F0E6D8] pb-2 sm:hidden">
            <button
              type="button"
              onClick={() => {
                setLocale("hi");
              }}
              className={cn(
                "flex-1 rounded-lg py-2 text-sm font-semibold",
                locale === "hi" ? "bg-[#0D7C66] text-white" : "bg-[#F0FAF7] text-[#5C4A3A]",
              )}
            >
              {t("lang.hindi")}
            </button>
            <button
              type="button"
              onClick={() => {
                setLocale("en");
              }}
              className={cn(
                "flex-1 rounded-lg py-2 text-sm font-semibold",
                locale === "en" ? "bg-[#0D7C66] text-white" : "bg-[#F0FAF7] text-[#5C4A3A]",
              )}
            >
              {t("lang.english")}
            </button>
          </div>
          <p className="px-2 py-1 text-xs font-medium uppercase tracking-wide text-[#8A7968]">
            {locale === "hi" ? "क्षेत्रीय भाषाएँ" : "Regional languages"}
          </p>
          <ul className="max-h-48 overflow-y-auto">
            {REGIONAL_LANGUAGES.map((lang) => (
              <li key={lang.id}>
                <button
                  type="button"
                  disabled
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm text-[#8A7968] opacity-70"
                >
                  <span>
                    <span className="font-[family-name:var(--font-mukta)]">{lang.hi}</span>
                    <span className="ml-2 text-xs text-[#A89888]">{lang.en}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-[#F0E6D8] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#6B5C4E]">
                    {t("lang.comingSoon")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}