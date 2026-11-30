"use client";

import { useI18n } from "@/components/i18n-provider";

export default function ElderSosPage() {
  const { pick } = useI18n();
  return (
    <div className="space-y-4 rounded-2xl border-2 border-[#B42318] bg-[#FEF3F2] p-6">
      <h1 className="font-[family-name:var(--font-mukta)] text-2xl font-semibold text-[#B42318]">{pick("Urgent help", "तुरंत मदद")}</h1>
      <p className="font-[family-name:var(--font-mukta)] text-lg leading-relaxed">
        {pick(
          "If you feel chest pain, breathlessness, or you have fallen — stop exercising and call your family or ",
          "सीने में दर्द, साँस फूलना या गिरने की स्थिति में कसरत बंद करें और परिवार को या ",
        )}
        <strong>112</strong>
        {pick(".", " पर कॉल करें।")}
      </p>
      <a href="tel:112" className="flex min-h-14 items-center justify-center rounded-2xl bg-[#B42318] text-lg font-semibold text-white">
        {pick("Call 112", "112 पर कॉल करें")}
      </a>
      <p className="text-xs text-[#8A7968]">{pick("Sahara is an exercise coach, not an emergency service.", "सहारा कसरत कोच है, आपातकालीन सेवा नहीं।")}</p>
    </div>
  );
}
