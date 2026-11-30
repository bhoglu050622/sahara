"use client";

import { useI18n } from "@/components/i18n-provider";

export function AppLogoutButton() {
  const { t } = useI18n();
  return (
    <button
      type="button"
      className="text-sm font-medium text-[#6B5C4E] hover:text-[#0D7C66]"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        window.location.href = "/";
      }}
    >
      {t("nav.logout")}
    </button>
  );
}