"use client";

import { CallScreen } from "@/components/call/call-screen";
import { useI18n } from "@/components/i18n-provider";

export default function ElderSessionPage() {
  const { pick } = useI18n();
  return (
    <div>
      <h1 className="mb-4 font-[family-name:var(--font-mukta)] text-2xl font-semibold">{pick("Today's exercise", "आज की कसरत")}</h1>
      <p className="mb-4 text-sm text-[#6B5C4E]">
        {pick("Answer by speaking when the mic is on. Buttons are only a backup.", "माइक चालू हो तो बोलकर जवाब दीजिए। बटन सिर्फ़ बैकअप हैं।")}
      </p>
      <CallScreen />
    </div>
  );
}
