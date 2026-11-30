"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { DEMO_ELDER, DEMO_FAMILY } from "@/lib/auth/constants";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";

type Role = "elder" | "family";

export function DemoEntryButtons({ className, compact = false }: { className?: string; compact?: boolean }) {
  const [busy, setBusy] = useState<Role | null>(null);
  const { t, locale } = useI18n();
  const router = useRouter();

  const start = async (role: Role) => {
    setBusy(role);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const data = (await res.json()) as { redirect?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Demo login failed");
      // Client-side navigation keeps this tap's user activation, so the browser lets Sahara
      // speak as soon as the call auto-answers (a full page load would start muted).
      router.push(data.redirect ?? (role === "elder" ? "/elder/session?start=1" : "/family"));
      router.refresh();
    } catch {
      setBusy(null);
    }
  };

  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row", className)}>
      <button
        type="button"
        disabled={!!busy}
        onClick={() => start("elder")}
        className={cn(
          "flex min-h-14 flex-1 flex-col items-start justify-center rounded-2xl border-2 border-[#0D7C66] bg-[#0D7C66] px-5 py-3 text-left text-white shadow-sm transition hover:bg-[#0a6b58] disabled:opacity-70",
          compact && "min-h-12 py-2",
        )}
      >
        <span
          className={cn(
            "flex w-full items-center gap-2 text-lg font-semibold",
            locale === "hi" && "font-[family-name:var(--font-mukta)]",
          )}
        >
          {busy === "elder" ? <Loader2 className="size-5 animate-spin" /> : null}
          {t("demo.elderCta")}
        </span>
        <span className="text-sm text-white/85">{locale === "en" ? DEMO_ELDER.label : DEMO_ELDER.labelHi}</span>
      </button>
      <button
        type="button"
        disabled={!!busy}
        onClick={() => start("family")}
        className={cn(
          "flex min-h-14 flex-1 flex-col items-start justify-center rounded-2xl border-2 border-[#E8D8C4] bg-white px-5 py-3 text-left text-[#2A2118] shadow-sm transition hover:border-[#C45C26]/40 hover:bg-[#FFFBF7] disabled:opacity-70",
          compact && "min-h-12 py-2",
        )}
      >
        <span
          className={cn(
            "flex w-full items-center gap-2 text-lg font-semibold",
            locale === "hi" && "font-[family-name:var(--font-mukta)]",
          )}
        >
          {busy === "family" ? <Loader2 className="size-5 animate-spin" /> : null}
          {t("demo.familyCta")}
        </span>
        <span className="text-sm text-[#6B5C4E]">{locale === "en" ? DEMO_FAMILY.label : DEMO_FAMILY.labelHi}</span>
      </button>
    </div>
  );
}