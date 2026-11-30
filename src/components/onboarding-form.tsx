"use client";

import { useState } from "react";
import { CONDITIONS, LANGUAGES } from "@/lib/validation";
import { LANGUAGE_LABELS } from "@/lib/conversation/language";
import { CONDITION_LABELS } from "@/lib/conversation/exercises";
import type { User } from "@/lib/types";

export function OnboardingForm({ user }: { user: User }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inviteCode, setInviteCode] = useState("");
  const [form, setForm] = useState({
    name: user.name,
    salutation: "Taya ji",
    phone: "",
    age: "72",
    language: "hindi",
    callTime: "07:30",
    condition: "knee_pain",
    doctorLimits: "Doctor ne zyada jhukna mana kiya hai.",
    city: "Indore",
    familyPhone: "",
    familyWhatsapp: "",
    whatsappOptIn: true,
  });

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const payload =
        user.role === "family"
          ? { inviteCode, name: form.name }
          : {
              ...form,
              age: Number(form.age),
              familyPhone: form.familyPhone || form.familyWhatsapp,
              familyWhatsapp: form.familyWhatsapp || form.familyPhone,
              familyName: "Family",
              familyRelation: "Beta/Beti",
            };
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Onboarding failed");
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
        <h2 className="font-[family-name:var(--font-mukta)] text-2xl font-bold">परिवार को जोड़ें</h2>
        <p className="text-sm text-[#6B5C4E]">Ask your parent for the 6-digit code from their Sahara app, or use sandbox code <strong>482916</strong>.</p>
        <input
          className="w-full rounded-xl border border-[#E8D8C4] px-4 py-3 text-2xl tracking-widest"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="482916"
        />
        {error && <p className="text-sm text-[#B42318]">{error}</p>}
        <button type="button" disabled={busy || inviteCode.length < 6} onClick={() => void submit()} className="w-full rounded-xl bg-[#0D7C66] py-3 font-semibold text-white disabled:opacity-50">
          Link elder profile
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-2xl border border-[#E8D8C4] bg-white p-6">
      <h2 className="font-[family-name:var(--font-mukta)] text-2xl font-bold">आपके बारे में</h2>
      <label className="block text-sm">
        Name
        <input className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2 text-lg" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </label>
      <label className="block text-sm">
        Sahara should say
        <input className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.salutation} onChange={(e) => setForm({ ...form, salutation: e.target.value })} placeholder="Taya ji" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm">
          Age
          <input className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
        </label>
        <label className="block text-sm">
          Call time
          <input className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.callTime} onChange={(e) => setForm({ ...form, callTime: e.target.value })} />
        </label>
      </div>
      <label className="block text-sm">
        Language
        <select className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {LANGUAGE_LABELS[l].hi} / {LANGUAGE_LABELS[l].en}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Condition
        <select className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
          {CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {CONDITION_LABELS[c].hi}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        Doctor limits (plain words)
        <textarea className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" rows={2} value={form.doctorLimits} onChange={(e) => setForm({ ...form, doctorLimits: e.target.value })} />
      </label>
      <label className="block text-sm">
        Family WhatsApp (+91)
        <input className="mt-1 w-full rounded-lg border border-[#E8D8C4] px-3 py-2" value={form.familyWhatsapp} onChange={(e) => setForm({ ...form, familyWhatsapp: e.target.value })} placeholder="94XXX XXXXX" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.whatsappOptIn} onChange={(e) => setForm({ ...form, whatsappOptIn: e.target.checked })} />
        WhatsApp summaries (mock in sandbox)
      </label>
      {error && <p className="text-sm text-[#B42318]">{error}</p>}
      <button type="button" disabled={busy} onClick={() => void submit()} className="w-full rounded-xl bg-[#0D7C66] py-3 font-semibold text-white">
        Save &amp; start
      </button>
    </div>
  );
}