"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Hand, Loader2, PersonStanding, Phone, Volume2, Activity, Bone } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createEngine, step } from "@/lib/conversation/engine";
import { CONDITION_LABELS } from "@/lib/conversation/exercises";
import { LANGUAGE_LABELS, SALUTATIONS } from "@/lib/conversation/language";
import { useAppState } from "@/lib/client/use-app-state";
import { SaharaVoice } from "@/lib/client/voice";
import { cn } from "@/lib/utils";
import { CONDITIONS, formatPhone, LANGUAGES, validateElder, type FieldErrors } from "@/lib/validation";
import type { Condition, ElderInput, Language } from "@/lib/types";

const CONDITION_ICONS: Record<Condition, typeof Bone> = {
  knee_pain: Bone,
  hip_fracture: Bone,
  back_pain: PersonStanding,
  hand_fracture: Hand,
  general_strength: Activity,
  general_mobility: Activity,
};

const EMPTY: ElderInput = {
  name: "",
  salutation: "Taya ji",
  phone: "",
  language: "hindi",
  callTime: "07:30",
  condition: "knee_pain",
  city: "",
  familyName: "",
  familyRelation: "",
  familyWhatsapp: "",
};

function Chips<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; primary: string; secondary?: string; icon?: typeof Bone }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const selected = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cn(
              "flex min-h-12 items-center gap-2 rounded-2xl px-4 py-2 text-left text-base ring-1 transition-colors",
              selected ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-border hover:bg-muted",
            )}
          >
            {Icon && <Icon className="size-5 shrink-0" aria-hidden />}
            <span className="leading-tight">
              <span className="block font-semibold">{o.primary}</span>
              {o.secondary && <span className="block text-sm opacity-80">{o.secondary}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-base font-semibold">
        {label}
      </Label>
      {children}
      {hint && !error && <p className="text-sm text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function SetupForm() {
  const { data, loading, error, refresh } = useAppState();
  const [form, setForm] = useState<ElderInput>(EMPTY);
  const [customSalutation, setCustomSalutation] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const voiceRef = useRef<SaharaVoice | null>(null);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (!data || loadedRef.current) return;
    loadedRef.current = true;
    const e = data.elder;
    const next: ElderInput = {
      name: e.name,
      salutation: e.salutation,
      phone: formatPhone(e.phone),
      language: e.language,
      callTime: e.callTime,
      condition: e.condition,
      city: e.city,
      familyName: e.familyName,
      familyRelation: e.familyRelation,
      familyWhatsapp: formatPhone(e.familyWhatsapp),
    };
    // Populate the form once from the loaded profile.
    setForm(next);
    setCustomSalutation(!SALUTATIONS.some((s) => s.roman === e.salutation));
  }, [data]);

  const set = <K extends keyof ElderInput>(key: K, value: ElderInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const previewGreeting = () => {
    voiceRef.current ??= new SaharaVoice();
    const voice = voiceRef.current;
    voice.unlock();
    voice.cancel();
    voice.speechLocale = form.language === "english" ? "en-IN" : "hi-IN";
    const { lines } = step(
      createEngine({ salutation: form.salutation || "ji", condition: form.condition, language: form.language, callTime: form.callTime }),
      { type: "start" },
    );
    (async () => {
      for (const l of lines) await voice.speak(l);
    })();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const { value, errors: found } = validateElder(form);
    setErrors(found);
    if (!value) {
      const first = Object.keys(found)[0];
      document.getElementById(`field-${first}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/elder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrors(json.errors ?? {});
        throw new Error(json.error ?? "Could not save");
      }
      setSaved(true);
      refresh();
    } catch (err) {
      setServerError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[40vh] place-items-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label="Loading" />
      </div>
    );
  }
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Could not load the profile</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => refresh()} className="h-11 px-4 text-base">
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  const inputClass = "h-12 text-lg md:text-lg";

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Elder · बुज़ुर्ग</CardTitle>
            <CardDescription className="text-base">Who will Sahara call every morning?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <Field id="field-name" label="Elder's name · नाम" error={errors.name}>
              <Input
                id="field-name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Shyam Sundar Prasad"
                className={inputClass}
                aria-invalid={!!errors.name}
                autoComplete="name"
              />
            </Field>
            <Field id="field-salutation" label="How should Sahara address them? · कैसे बुलाएँ?" error={errors.salutation}>
              <div id="field-salutation" tabIndex={-1}>
                <Chips
                  label="Salutation"
                  value={customSalutation ? "__custom" : form.salutation}
                  options={[
                    ...SALUTATIONS.slice(0, 8).map((s) => ({ value: s.roman, primary: s.roman, secondary: s.deva })),
                    { value: "__custom", primary: "Other", secondary: "अन्य" },
                  ]}
                  onChange={(v) => {
                    if (v === "__custom") {
                      setCustomSalutation(true);
                      set("salutation", "");
                    } else {
                      setCustomSalutation(false);
                      set("salutation", v);
                    }
                  }}
                />
              </div>
              {customSalutation && (
                <Input
                  value={form.salutation}
                  onChange={(e) => set("salutation", e.target.value)}
                  placeholder="e.g. Nanaji, Bade Papa, Masi ji"
                  className={cn(inputClass, "mt-2")}
                  aria-label="Custom salutation"
                />
              )}
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="field-phone" label="Phone number · फ़ोन नंबर" hint="Works with keypad phones too" error={errors.phone}>
                <Input
                  id="field-phone"
                  type="tel"
                  inputMode="tel"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="+91 98350 41267"
                  className={inputClass}
                  aria-invalid={!!errors.phone}
                />
              </Field>
              <Field id="field-city" label="City · शहर" hint="Optional">
                <Input id="field-city" value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Jamshedpur" className={inputClass} />
              </Field>
            </div>
            <Field id="field-language" label="Language · भाषा" error={errors.language}>
              <div id="field-language" tabIndex={-1}>
                <Chips<Language>
                  label="Language"
                  value={form.language}
                  options={LANGUAGES.map((l) => ({ value: l, primary: LANGUAGE_LABELS[l].en, secondary: LANGUAGE_LABELS[l].hi }))}
                  onChange={(v) => set("language", v)}
                />
              </div>
            </Field>
            <Field id="field-callTime" label="Daily call time · रोज़ कॉल का समय" error={errors.callTime}>
              <Input
                id="field-callTime"
                type="time"
                value={form.callTime}
                onChange={(e) => set("callTime", e.target.value)}
                className={cn(inputClass, "max-w-48")}
                aria-invalid={!!errors.callTime}
              />
            </Field>
            <Field id="field-condition" label="Condition · तकलीफ़" error={errors.condition}>
              <div id="field-condition" tabIndex={-1}>
                <Chips<Condition>
                  label="Condition"
                  value={form.condition}
                  options={CONDITIONS.map((c) => ({
                    value: c,
                    primary: CONDITION_LABELS[c].en,
                    secondary: CONDITION_LABELS[c].hi,
                    icon: CONDITION_ICONS[c],
                  }))}
                  onChange={(v) => set("condition", v)}
                />
              </div>
            </Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Family · परिवार</CardTitle>
            <CardDescription className="text-base">Who gets the daily WhatsApp update and urgent alerts?</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="field-familyName" label="Your name · आपका नाम" hint="Optional">
                <Input id="field-familyName" value={form.familyName} onChange={(e) => set("familyName", e.target.value)} placeholder="Rohit Prasad" className={inputClass} />
              </Field>
              <Field id="field-familyRelation" label="Relation · रिश्ता" hint="Optional, e.g. Beta · Army, Udhampur">
                <Input
                  id="field-familyRelation"
                  value={form.familyRelation}
                  onChange={(e) => set("familyRelation", e.target.value)}
                  placeholder="Beta · Indian Army"
                  className={inputClass}
                />
              </Field>
            </div>
            <Field id="field-familyWhatsapp" label="Family WhatsApp number · व्हाट्सऐप नंबर" error={errors.familyWhatsapp}>
              <Input
                id="field-familyWhatsapp"
                type="tel"
                inputMode="tel"
                value={form.familyWhatsapp}
                onChange={(e) => set("familyWhatsapp", e.target.value)}
                placeholder="+91 94191 22834"
                className={inputClass}
                aria-invalid={!!errors.familyWhatsapp}
              />
            </Field>
          </CardContent>
        </Card>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Opening line · पहली बात</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="rounded-2xl bg-secondary p-3 text-base text-secondary-foreground">
              &ldquo;Namaste {form.salutation || "…"}, main Sahara bol rahi hoon. Aaj ke 10 minute ki kasrat karein?&rdquo;
            </p>
            <Button type="button" variant="outline" className="h-11 w-full text-base" onClick={previewGreeting}>
              <Volume2 aria-hidden /> Hear it · सुनिए
            </Button>
          </CardContent>
        </Card>
        {serverError && (
          <p className="rounded-2xl bg-red-50 p-3 text-red-800 ring-1 ring-red-200" role="alert">
            {serverError}
          </p>
        )}
        {saved && (
          <div className="rounded-2xl bg-emerald-50 p-4 text-emerald-900 ring-1 ring-emerald-200" role="status">
            <p className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="size-5" aria-hidden /> Saved · सेव हो गया
            </p>
            <p className="mt-1 text-sm">Sahara will call {form.salutation} daily at {form.callTime}.</p>
            <Link href="/call?start=1" className={cn(buttonVariants(), "mt-3 h-12 w-full text-base")}>
              <Phone aria-hidden /> Start call now · अभी कॉल करें
            </Link>
          </div>
        )}
        <Button type="submit" className="h-14 w-full text-lg" disabled={saving}>
          {saving ? <Loader2 className="animate-spin" aria-hidden /> : <CheckCircle2 aria-hidden />}
          Save · सेव करें
        </Button>
      </aside>
    </form>
  );
}
