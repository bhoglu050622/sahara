"use client";
import { isEnglishUi } from "@/lib/i18n";

import { useState } from "react";
import { CONDITIONS, LANGUAGES } from "@/lib/validation";
import { LANGUAGE_LABELS } from "@/lib/conversation/language";
import { CONDITION_LABELS } from "@/lib/conversation/exercises";
import type { User } from "@/lib/types";
import { normalizeIndianPhone } from "@/lib/validation";
import { useI18n } from "@/components/i18n-provider";

export function OnboardingForm({ user }: { user: User }) {
  const { locale, pick } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState("");
  const [form, setForm] = useState({
    name: user.name,
    salutation: "",
    phone: "",
    age: "",
    language: "hindi",
    callTime: "07:30",
    condition: "knee_pain",
    doctorLimits: "",
    city: "",
    familyName: "",
    familyPhone: "",
    familyWhatsapp: "",
    whatsappOptIn: true,
  });

  const submit = async () => {
    setError(null);
    if (user.role === "elder") {
      if (form.name.trim().length < 2) return setError(pick("Please enter your name.", "कृपया अपना नाम लिखिए।"));
      if (form.familyWhatsapp.trim() && !normalizeIndianPhone(form.familyWhatsapp)) {
        return setError(pick("Family WhatsApp must be a 10-digit Indian mobile number.", "परिवार का WhatsApp नंबर 10 अंकों का होना चाहिए।"));
      }
    }
    setBusy(true);
    try {
      const payload =
        user.role === "family"
          ? { inviteCode, name: form.name }
          : {
              ...form,
              salutation: form.salutation.trim() || "ji",
              age: form.age ? Number(form.age) : undefined,
              familyPhone: form.familyPhone || form.familyWhatsapp,
              familyWhatsapp: form.familyWhatsapp || form.familyPhone,
              familyName: form.familyName.trim() || undefined,
              familyRelation: "Family",
            };
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error === "Invalid invite code" ? pick("That code did not match. Check the 6 digits and try again.", "यह कोड सही नहीं है। 6 अंक जाँचकर फिर डालिए।") : data.error;
        throw new Error(msg ?? pick("Could not save. Try again.", "सेव नहीं हुआ। फिर कोशिश करें।"));
      }
      window.location.href = data.redirect ?? (user.role === "elder" ? "/elder" : "/family");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (user.role === "family") {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-2xl border border-[#E8D8C4] bg-white p-6">
        <h2 className="font-[family-name:var(--font-mukta)] text-2xl font-semibold">{pick("Link your parent's profile", "माता-पिता की प्रोफ़ाइल जोड़ें")}</h2>
        <p className="text-sm text-[#6B5C4E]">
          {pick("Enter the 6-digit family code shown on your parent's Sahara home screen. Sandbox code: ", "माता-पिता की सहारा होम स्क्रीन पर दिखा 6 अंकों का परिवार कोड डालिए। सैंडबॉक्स कोड: ")}
          <strong>482916</strong>
        </p>
        <input
          className="w-full rounded-xl border border-[#E8D8C4] px-4 py-3 text-2xl tracking-widest"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="482916"
          inputMode="numeric"
          aria-label={pick("Family code", "परिवार कोड")}
        />
        {error && <p className="text-sm text-[#B42318]">{error}</p>}
        <button type="button" disabled={busy || inviteCode.length < 6} onClick={() => void submit()} className="w-full rounded-xl bg-[#0D7C66] py-3 font-medium text-white transition-colors hover:bg-[#0a6b58] disabled:opacity-50">
          {pick("Link profile", "प्रोफ़ाइल जोड़ें")}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-2xl border border-[#E8D8C4] bg-white p-6">
      <h2 className="font-[family-name:var(--font-mukta)] text-2xl font-semibold">{pick("About you", "आपके बारे में")}</h2>
      <label className="block text-sm">
        {pick("Your name", "आपका नाम")}
        <input className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2 text-lg" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </label>
      <label className="block text-sm">
        {pick("How should Sahara address you?", "सहारा आपको क्या कहकर बुलाए?")}
        <input className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.salutation} onChange={(e) => setForm({ ...form, salutation: e.target.value })} placeholder={pick("e.g. Papa ji, Mummy, Dadi ji", "जैसे पापा जी, मम्मी, दादी जी")} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          {pick("Age", "उम्र")}
          <input className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" inputMode="numeric" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value.replace(/\D/g, "").slice(0, 3) })} />
        </label>
        <label className="block text-sm">
          {pick("Daily call time", "रोज़ कॉल का समय")}
          <input type="time" className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.callTime} onChange={(e) => setForm({ ...form, callTime: e.target.value || "07:30" })} />
        </label>
      </div>
      <label className="block text-sm">
        {pick("Language", "भाषा")}
        <select className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {isEnglishUi(locale) ? LANGUAGE_LABELS[l].en : LANGUAGE_LABELS[l].hi}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        {pick("What are you recovering from?", "किस तकलीफ़ के लिए कसरत?")}
        <select className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {isEnglishUi(locale) ? CONDITION_LABELS[c].en : CONDITION_LABELS[c].hi}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        {pick("Anything your doctor said to avoid? (optional)", "डॉक्टर ने किस चीज़ से मना किया है? (वैकल्पिक)")}
        <textarea className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" rows={2} value={form.doctorLimits} onChange={(e) => setForm({ ...form, doctorLimits: e.target.value })} placeholder={pick("e.g. no deep bending", "जैसे ज़्यादा झुकना मना है")} />
      </label>
      <label className="block text-sm">
        {pick("Family member's name (optional)", "परिवार के सदस्य का नाम (वैकल्पिक)")}
        <input className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.familyName} onChange={(e) => setForm({ ...form, familyName: e.target.value })} placeholder={pick("e.g. Rohit", "जैसे रोहित")} />
      </label>
      <label className="block text-sm">
        {pick("Family WhatsApp number (optional — or share your family code later)", "परिवार का WhatsApp नंबर (वैकल्पिक — या बाद में परिवार कोड भेजें)")}
        <input className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" inputMode="tel" value={form.familyWhatsapp} onChange={(e) => setForm({ ...form, familyWhatsapp: e.target.value })} placeholder="94XXX XXXXX" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.whatsappOptIn} onChange={(e) => setForm({ ...form, whatsappOptIn: e.target.checked })} />
        {pick("Send my family a WhatsApp update after each call", "हर कॉल के बाद परिवार को WhatsApp पर जानकारी भेजें")}
      </label>
      {error && <p className="text-sm text-[#B42318]">{error}</p>}
      <button type="button" disabled={busy} onClick={() => void submit()} className="w-full rounded-xl bg-[#0D7C66] py-3 font-medium text-white transition-colors hover:bg-[#0a6b58] disabled:opacity-50">
        {pick("Save and continue", "सेव करें और आगे बढ़ें")}
      </button>
    </div>
  );
}