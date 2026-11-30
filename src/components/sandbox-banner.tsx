"use client";

import { Shield } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";

export function SandboxBanner() {
  const { t } = useI18n();
  return (
    <div className="border-b border-[#2A2118]/8 bg-[#F3EEE6] px-4 py-2 text-center text-sm text-[#5C4A3A]" role="status">
      <Shield className="mr-1.5 inline size-4 align-text-bottom text-[#8A7968]" aria-hidden />
      {t("sandbox.banner")}
    </div>
  );
}