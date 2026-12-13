"use client";

import { useRouter } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";

export function AppLogoutButton() {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <button
      type="button"
      className="inline-flex min-h-11 items-center whitespace-nowrap px-2 text-base font-medium text-[#6B5C4E] hover:text-[#0D7C66]"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.replace("/");
        router.refresh();
      }}
    >
      {t("nav.logout")}
    </button>
  );
}
