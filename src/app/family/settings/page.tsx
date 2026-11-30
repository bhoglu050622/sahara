"use client";

import Link from "next/link";
import { ChevronRight, Loader2, PlugZap } from "lucide-react";
import { useAppState } from "@/lib/client/use-app-state";
import { useI18n } from "@/components/i18n-provider";
import { CONDITION_LABELS } from "@/lib/conversation/exercises";
import { formatClock } from "@/lib/conversation/language";
import { formatPhone } from "@/lib/validation";

export default function FamilySettingsPage() {
  const { data, loading } = useAppState();
  const { locale, pick } = useI18n();

  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-mukta)] text-2xl font-bold">{pick("Settings", "सेटिंग")}</h1>

      {loading ? (
        <Loader2 className="size-6 animate-spin text-[#6B5C4E]" aria-label={pick("Loading", "लोड हो रहा है")} />
      ) : data?.elder ? (
        <section className="rounded-2xl border border-[#E8D8C4] bg-white p-5">
          <p className="text-sm text-[#6B5C4E]">{pick("Linked elder", "जुड़े हुए बुज़ुर्ग")}</p>
          <p className="mt-1 text-lg font-semibold">
            {data.elder.salutation} · {data.elder.name}
          </p>
          <dl className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-[#6B5C4E]">{pick("Condition", "तकलीफ़")}</dt>
              <dd className="font-medium">{locale === "en" ? CONDITION_LABELS[data.elder.condition].en : CONDITION_LABELS[data.elder.condition].hi}</dd>
            </div>
            <div>
              <dt className="text-[#6B5C4E]">{pick("Elder's phone", "बुज़ुर्ग का फ़ोन")}</dt>
              <dd className="font-medium">{formatPhone(data.elder.phone)}</dd>
            </div>
            <div>
              <dt className="text-[#6B5C4E]">{pick("Daily call", "रोज़ की कॉल")}</dt>
              <dd className="font-medium">
                {formatClock(data.elder.callTime)}{" "}
                <Link href="/family/schedule" className="text-[#0D7C66] underline-offset-2 hover:underline">
                  {pick("Change", "बदलें")}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="text-[#6B5C4E]">{pick("WhatsApp updates go to", "WhatsApp अपडेट किसे")}</dt>
              <dd className="font-medium">
                {data.elder.familyName} · {formatPhone(data.elder.familyWhatsapp)}
              </dd>
            </div>
          </dl>
        </section>
      ) : null}

      {data?.providers && (
        <section className="rounded-2xl border border-[#E8D8C4] bg-white p-5">
          <p className="font-semibold">{pick("Services", "सेवाएँ")}</p>
          <ul className="mt-2 divide-y divide-[#E8D8C4] text-sm">
            {data.providers.map((p) => (
              <li key={p.kind} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  {p.kind === "telephony"
                    ? pick("Phone calls", "फ़ोन कॉल")
                    : p.kind === "llm"
                      ? pick("Summary wording (LLM)", "सारांश की भाषा (LLM)")
                      : p.label}
                </span>
                <span className={p.demo ? "rounded-full bg-[#FFF8F0] px-2 py-0.5 text-[#8A5A2B] ring-1 ring-[#E8D8C4]" : "rounded-full bg-[#F0FAF7] px-2 py-0.5 text-[#0D7C66]"}>
                  {p.demo ? pick("Sandbox · key not set", "सैंडबॉक्स · key सेट नहीं") : pick(`Live · ${p.provider}`, `लाइव · ${p.provider}`)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link
        href="/family/settings/integrations"
        className="flex items-center justify-between gap-3 rounded-2xl border border-[#E8D8C4] bg-white p-5 hover:border-[#0D7C66]/40"
      >
        <span className="flex items-start gap-3">
          <PlugZap className="mt-0.5 size-5 text-[#0D7C66]" aria-hidden />
          <span>
            <span className="block font-semibold">{pick("Integrations (sandbox)", "इंटीग्रेशन (सैंडबॉक्स)")}</span>
            <span className="mt-1 block text-sm text-[#6B5C4E]">
              {pick("Twilio / Exotel call, WhatsApp and LLM payloads, exactly as they would be sent", "Twilio / Exotel कॉल, WhatsApp और LLM पेलोड, ठीक वैसे जैसे भेजे जाते")}
            </span>
          </span>
        </span>
        <ChevronRight className="size-5 text-[#6B5C4E]" aria-hidden />
      </Link>
    </div>
  );
}
