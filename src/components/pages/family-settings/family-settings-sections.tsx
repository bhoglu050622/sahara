"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRight, Phone, UserRound } from "lucide-react";
import type { Elder } from "@/lib/types";
import { LANGUAGE_LABELS } from "@/lib/conversation/language";
import { familySeed } from "@/lib/family/view-model";
import {
  displayElderName,
  displayFamilyName,
  displaySalutation,
  formatClockForUi,
} from "@/lib/i18n/persona-display";
import type { UiLocale } from "@/lib/i18n/types";
import { formatPhone } from "@/lib/validation";
import { ToggleSwitch } from "@/components/pages/family-settings/toggle-switch";
import type { FamilyNotificationPrefs } from "@/components/pages/family-settings/settings-prefs";
import { maskIndianPhone } from "@/components/pages/family-settings/settings-prefs";

const card =
  "scroll-mt-24 rounded-card border border-rule bg-sheet p-5 shadow-[0_1px_0_rgb(28_24_19/0.04)] sm:p-6 lg:scroll-mt-28";

const rowLink =
  "group flex min-h-11 min-w-0 items-center justify-between gap-3 rounded-tile px-2 py-2 transition-colors hover:bg-paper-2 focus-visible:outline-none focus-visible:shadow-focus";

function BilingualLine({ roman, deva }: { roman: string; deva: string }) {
  return (
    <>
      <span className="block">{roman}</span>
      <span className="mt-0.5 block font-[family-name:var(--font-mukta)] text-caption text-ink-3">{deva}</span>
    </>
  );
}

export function ProfileSection({
  locale,
  familyName,
  familyCity,
  familyWhatsapp,
}: {
  locale: UiLocale;
  familyName: string;
  familyCity: string;
  familyWhatsapp: string;
}) {
  const name = displayFamilyName(locale, familyName);
  return (
    <section id="profile" className={card} aria-labelledby="settings-profile-heading">
      <h2 id="settings-profile-heading" className="font-display text-title font-semibold text-ink">
        Profile
      </h2>
      <p className="mt-1 text-caption text-ink-3">Who receives WhatsApp summaries and safety alerts</p>
      <div className="mt-5 flex min-w-0 gap-4">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-tile border border-rule bg-paper-2">
          <Image
            src="/v4-media/rohit-bengaluru-whatsapp.png"
            alt=""
            fill
            sizes="64px"
            className="object-cover"
          />
        </div>
        <dl className="min-w-0 flex-1 space-y-3 text-body">
          <div>
            <dt className="text-caption text-ink-3">Family contact</dt>
            <dd className="font-bold text-ink">{name}</dd>
            <dd className="text-caption text-ink-2">{familyCity || familySeed.son.city}</dd>
          </div>
          <div>
            <dt className="text-caption text-ink-3">WhatsApp</dt>
            <dd className="font-mono text-body font-medium tabular-nums text-ink">{maskIndianPhone(familyWhatsapp)}</dd>
          </div>
        </dl>
      </div>
      <p className="mt-4 flex items-start gap-2 rounded-tile bg-paper-2 px-3 py-3 text-caption text-ink-2">
        <UserRound className="mt-0.5 size-5 shrink-0 text-ink-3" aria-hidden />
        <span>
          To change your name or WhatsApp number, open{" "}
          <Link href="/family/settings/integrations" className="font-bold text-neem-700 underline-offset-2 hover:underline">
            Call &amp; WhatsApp channels
          </Link>{" "}
          and verify the new device.
        </span>
      </p>
    </section>
  );
}

export function PapaJiSection({ locale, elder }: { locale: UiLocale; elder: Elder }) {
  const age = elder.age ?? familySeed.elder.age;
  const lang = LANGUAGE_LABELS[elder.language]?.en ?? "Hindi";
  return (
    <section id="papa-ji" className={card} aria-labelledby="settings-papa-heading">
      <h2 id="settings-papa-heading" className="font-display text-title font-semibold text-ink">
        Papa ji
      </h2>
      <p className="mt-1 font-[family-name:var(--font-mukta)] text-caption text-ink-3">पापा जी · श्याम सुंदर प्रसाद</p>
      <div className="mt-5 flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
        <div className="relative h-28 w-full min-w-0 shrink-0 overflow-hidden rounded-tile border border-rule bg-paper-2 sm:h-24 sm:w-32">
          <Image
            src="/v4-media/papaji-gentle-mobility.png"
            alt="Papa ji seated for gentle knee mobility"
            fill
            sizes="(max-width: 640px) 100vw, 128px"
            className="object-cover object-top"
          />
        </div>
        <dl className="min-w-0 flex-1 grid gap-3 text-body sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-caption text-ink-3">Name</dt>
            <dd className="font-bold text-ink">
              {displaySalutation(locale, elder.salutation)} · {displayElderName(locale, elder.name)}
            </dd>
          </div>
          <div>
            <dt className="text-caption text-ink-3">Age · city</dt>
            <dd className="font-medium text-ink">
              {age} · {elder.city || familySeed.elder.city}
            </dd>
          </div>
          <div>
            <dt className="text-caption text-ink-3">Sahara speaks</dt>
            <dd className="font-medium text-ink">{lang}</dd>
          </div>
          <div>
            <dt className="text-caption text-ink-3">Phone</dt>
            <dd className="font-mono font-medium tabular-nums text-ink">{maskIndianPhone(elder.phone)}</dd>
            <dd className="text-caption text-ink-3">Keypad phone · no smartphone required</dd>
          </div>
        </dl>
      </div>
      <div className="mt-4 divide-y divide-rule rounded-tile border border-rule">
        <Link href="/family/schedule" className={rowLink}>
          <span className="min-w-0 text-body text-ink-2">
            <span className="block font-bold text-ink">Morning call &amp; language</span>
            <span className="text-caption">Today · {formatClockForUi(locale, elder.callTime)} IST</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
        <Link href="/family/schedule" className={rowLink}>
          <span className="min-w-0 text-body text-ink-2">
            <span className="block font-bold text-ink">Safe movement limits</span>
            <span className="text-caption">Set with Dr. Neha Mehta · Week 3</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

export function SafetySection({
  prefs,
  onPrefChange,
  familyName,
  familyPhone,
}: {
  prefs: FamilyNotificationPrefs;
  onPrefChange: (patch: Partial<FamilyNotificationPrefs>) => void;
  familyName: string;
  familyPhone: string;
}) {
  const contact = displayFamilyName("en-IN", familyName);
  return (
    <section id="safety" className={card} aria-labelledby="settings-safety-heading">
      <h2 id="settings-safety-heading" className="font-display text-title font-semibold text-ink">
        Safety rules
      </h2>
      <ul className="mt-5 space-y-6">
        <li>
          <ToggleSwitch
            checked
            locked
            label="Key 9 / Ruko pauses Sahara in under 300 ms"
            description="Sahara stops speaking and waits for Papa ji to continue or end the call."
          />
        </li>
        <li className="border-t border-rule pt-6">
          <ToggleSwitch
            checked={prefs.bahutStopsAndMessages}
            onChange={(next) => onPrefChange({ bahutStopsAndMessages: next })}
            label="If pain is Bahut, stop and message Rohit"
            description="Sahara ends the move, rests, and sends you a safety note on WhatsApp."
          />
        </li>
      </ul>
      <div className="mt-6 rounded-tile border border-rule bg-paper px-4 py-4">
        <p className="text-body font-bold text-ink">Emergency contacts</p>
        <ul className="mt-3 space-y-3 text-body text-ink-2">
          <li className="flex min-w-0 items-center gap-3">
            <Phone className="size-5 shrink-0 text-neem" aria-hidden />
            <span className="min-w-0">
              <span className="block font-bold text-ink">{contact}</span>
              <a
                href={`tel:${familyPhone}`}
                className="font-mono text-caption tabular-nums text-neem-700 underline-offset-2 hover:underline"
              >
                {formatPhone(familyPhone)}
              </a>
            </span>
          </li>
          <li className="flex min-w-0 items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-laal-50 font-display text-lg font-bold text-laal">
              112
            </span>
            <span>
              <span className="block font-bold text-ink">Local emergency · 112</span>
              <span className="text-caption text-ink-3">Use for chest pain, a fall, or sudden confusion</span>
            </span>
          </li>
        </ul>
      </div>
      <p className="mt-5 border-t border-rule pt-5 text-lead font-display font-semibold text-ink">
        Never push through pain.
      </p>
      <p className="font-[family-name:var(--font-mukta)] text-caption text-ink-3">दर्द में ज़बरदस्ती नहीं — आराम पहले।</p>
    </section>
  );
}

export function NotificationsSection({
  prefs,
  onPrefChange,
}: {
  prefs: FamilyNotificationPrefs;
  onPrefChange: (patch: Partial<FamilyNotificationPrefs>) => void;
}) {
  return (
    <section id="notifications" className={card} aria-labelledby="settings-notify-heading">
      <h2 id="settings-notify-heading" className="font-display text-title font-semibold text-ink">
        Notifications
      </h2>
      <p className="mt-1 text-caption text-ink-3">WhatsApp to Rohit · Bengaluru</p>
      <ul className="mt-5 space-y-6">
        <li>
          <ToggleSwitch
            checked={prefs.morningSummary}
            onChange={(next) => onPrefChange({ morningSummary: next })}
            label="Morning summary · 7:30 AM IST"
            description="Minutes moved, pain trend, and whether all four exercises finished."
          />
        </li>
        <li className="border-t border-rule pt-6">
          <ToggleSwitch
            checked={prefs.safetyInstant}
            onChange={(next) => onPrefChange({ safetyInstant: next })}
            label="Safety alerts · instantly"
            description="9 / Ruko pauses, Bahut pain, or a missed check-in."
          />
        </li>
        <li className="border-t border-rule pt-6">
          <ToggleSwitch
            checked={prefs.weeklySunday}
            onChange={(next) => onPrefChange({ weeklySunday: next })}
            label="Weekly recap · Sunday evening"
            description="Streak, adherence, and Dr. Neha&apos;s review notes when ready."
          />
        </li>
      </ul>
    </section>
  );
}

export function PrivacySection({ onDeleteClick }: { onDeleteClick: () => void }) {
  return (
    <section id="privacy" className={card} aria-labelledby="settings-privacy-heading">
      <h2 id="settings-privacy-heading" className="font-display text-title font-semibold text-ink">
        Privacy
      </h2>
      <ul className="mt-5 space-y-4 text-body text-ink-2">
        <li className="rounded-tile bg-neem-50 px-4 py-4">
          <p className="text-caption font-bold text-neem-700">On-device camera</p>
          <BilingualLine
            roman="Camera stays on this device; video is never uploaded."
            deva="कैमरा इसी फ़ोन पर रहता है — वीडियो सर्वर पर नहीं जाता।"
          />
        </li>
      </ul>
      <button
        type="button"
        onClick={onDeleteClick}
        className="mt-6 min-h-11 w-full rounded-btn border border-laal/30 bg-laal-50 px-4 py-3 text-left text-body font-bold text-laal transition-colors hover:bg-laal-50/80 focus-visible:outline-none focus-visible:shadow-focus sm:w-auto"
      >
        Delete Papa ji&apos;s data
        <span className="mt-1 block text-caption font-medium text-laal-dark">Requires typing DELETE · cannot be undone</span>
      </button>
    </section>
  );
}

export function CareTeamSection() {
  const { physio } = familySeed;
  return (
    <section id="care-team" className={card} aria-labelledby="settings-care-heading">
      <h2 id="settings-care-heading" className="font-display text-title font-semibold text-ink">
        Care team
      </h2>
      <p className="mt-1 text-caption text-ink-3">Physio program review · Indore ↔ Bengaluru</p>
      <div className="mt-5 flex min-w-0 gap-4">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-tile border border-rule bg-paper-2">
          <Image
            src="/v4-media/video-companion-physio.png"
            alt=""
            fill
            sizes="64px"
            className="object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-body font-bold text-ink">{physio.name}</p>
          <p className="mt-1 text-caption text-ink-2">{physio.program}</p>
          <p className="mt-3 text-body text-ink-2">
            Reviewing Papa ji&apos;s reps, pauses, and pain notes.{" "}
            <span className="font-mono text-caption font-medium tabular-nums text-neem-700">
              {physio.progress}% reviewed this week
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}

export function ChannelsLinkRow() {
  return (
    <Link
      href="/family/settings/integrations"
      className="flex min-h-[3.25rem] min-w-0 items-center justify-between gap-3 rounded-card border border-rule bg-sheet p-5 shadow-[0_1px_0_rgb(28_24_19/0.04)] transition-all hover:border-terracotta/30 hover:shadow-warm focus-visible:outline-none focus-visible:shadow-focus"
    >
      <span className="min-w-0">
        <span className="block text-body font-bold text-ink">Call &amp; WhatsApp channels</span>
        <span className="mt-1 block text-caption text-ink-3">Morning phone, backup SMS, and verified numbers</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-ink-3" aria-hidden />
    </Link>
  );
}