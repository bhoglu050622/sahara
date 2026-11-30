"use client";

import Link from "next/link";
import { Loader2, MessageCircle, Mic, Phone } from "lucide-react";
import { useAppState } from "@/lib/client/use-app-state";
import { latestFamilyReply, streakDays, todaySession } from "@/lib/elder-home";
import { formatClock } from "@/lib/conversation/language";
import { STATUS_META } from "@/lib/labels";
import { formatPhone } from "@/lib/validation";
import { dateKey, formatLongDay, formatTimeIST } from "@/lib/dates";
import { useI18n } from "@/components/i18n-provider";

export function ElderHome() {
  const { data, loading, error } = useAppState({ pollMs: 5000 });
  const { locale, pick } = useI18n();

  if (loading) {
    return (
      <div className="grid min-h-[40vh] place-items-center text-[#6B5C4E]">
        <Loader2 className="size-8 animate-spin" aria-label={pick("Loading", "लोड हो रहा है")} />
      </div>
    );
  }
  if (error || !data?.elder) {
    return <p className="text-[#B42318]">{pick("Could not load your profile. Please refresh.", "प्रोफ़ाइल नहीं खुली। पेज दोबारा खोलिए।")}</p>;
  }

  const streak = streakDays(data.sessions);
  const today = todaySession(data.sessions);
  const status = today ? STATUS_META[today.status] : null;
  // Close the loop for the elder: show the family's latest WhatsApp reply from the last day.
  const familyReply = latestFamilyReply(data.messages);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-[#6B5C4E]">{formatLongDay(dateKey(), locale)}</p>
        <h1 className="mt-1 font-[family-name:var(--font-mukta)] text-3xl font-semibold">{data.elder.salutation}</h1>
        {data.elder.city && <p className="text-[#6B5C4E]">{data.elder.city}</p>}
      </div>

      {familyReply && (
        <div className="rounded-2xl border border-[#2A2118]/10 bg-white p-4" data-testid="family-reply">
          <p className="flex items-center gap-2 text-sm text-[#6B5C4E]">
            <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden />
            {pick(`${familyReply.toName} replied on WhatsApp`, `${familyReply.toName} ने WhatsApp पर जवाब दिया`)} · {formatTimeIST(familyReply.createdAt)}
          </p>
          <p className="mt-1 text-lg">“{familyReply.body}”</p>
        </div>
      )}

      <div className="rounded-2xl border border-[#2A2118]/10 bg-white p-5">
        <p className="text-sm text-[#6B5C4E]">{pick("Today's exercise", "आज की कसरत")}</p>
        {today && status ? (
          <p className="mt-2 text-lg">
            {pick("Today's call", "आज की कॉल")}: {locale === "en" ? status.en : status.hi} · {today.exercisesDone}/{today.exercisesTotal}{" "}
            {pick("exercises", "कसरत")}
          </p>
        ) : (
          <p className="mt-2 font-[family-name:var(--font-mukta)] text-lg">
            {pick("Start now and answer by voice", "अभी शुरू करें — आवाज़ में जवाब दें")}
          </p>
        )}
        <p className="mt-1 flex items-center gap-2 text-sm text-[#6B5C4E]">
          <Mic className="size-4" strokeWidth={1.75} aria-hidden />
          {pick("Answer by speaking in Chrome · big buttons as backup", "Chrome में बोलकर जवाब दें · बड़े बटन भी हैं")}
        </p>
        <Link
          href="/elder/session?start=1"
          className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[#0D7C66] text-lg font-medium text-white transition-colors hover:bg-[#0a6b58]"
        >
          <Phone className="size-5" aria-hidden />
          {today ? pick("Exercise again", "फिर से कसरत करें") : pick("Start today's exercise", "आज की कसरत शुरू करें")}
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[#2A2118]/10 bg-white p-4">
          <p className="text-sm text-[#6B5C4E]">{pick("Streak", "लगातार")}</p>
          <p className="mt-1 text-3xl font-medium tabular-nums">{streak}</p>
          <p className="text-xs text-[#8A7968]">{pick(streak === 1 ? "day in a row" : "days in a row", "दिन लगातार")}</p>
        </div>
        <div className="rounded-2xl border border-[#2A2118]/10 bg-white p-4">
          <p className="text-sm text-[#6B5C4E]">{pick("Daily call", "रोज़ की कॉल")}</p>
          <p className="mt-1 text-3xl font-medium tabular-nums">{formatClock(data.elder.callTime)}</p>
          <p className="text-xs text-[#8A7968]">{formatPhone(data.elder.phone)}</p>
        </div>
      </div>

      {data.inviteCode && (
        <div className="rounded-2xl border border-[#2A2118]/10 bg-white p-4">
          <p className="text-sm text-[#6B5C4E]">{pick("Family code", "परिवार कोड")}</p>
          <p className="mt-1 text-3xl font-medium tracking-[0.2em] tabular-nums" data-testid="invite-code">
            {data.inviteCode}
          </p>
          <p className="mt-1 text-sm text-[#6B5C4E]">
            {pick(
              "Share this with your son or daughter. They enter it after signing up to get your daily WhatsApp updates and alerts.",
              "यह कोड अपने बेटे या बेटी को भेजिए। साइन अप के बाद वे इसे डालेंगे तो उन्हें रोज़ WhatsApp पर जानकारी और अलर्ट मिलेंगे।",
            )}
          </p>
        </div>
      )}

      <Link
        href="/elder/sos"
        className="flex min-h-12 items-center justify-center rounded-xl border border-[#B42318]/40 bg-[#FEF3F2] text-base font-medium text-[#B42318] transition-colors hover:bg-[#FDE8E6]"
      >
        {pick("SOS / urgent help", "SOS · तुरंत मदद")}
      </Link>
    </div>
  );
}
