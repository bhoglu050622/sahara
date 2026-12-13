"use client";

import { useI18n } from "@/components/i18n-provider";
import { formatClock } from "@/lib/conversation/language";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Hand, Loader2, PersonStanding, Phone, Volume2, Activity, Bone } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createEngine, step } from "@/lib/conversation/engine";
import { CONDITION_LABELS } from "@/lib/conversation/exercises";
import { SALUTATIONS } from "@/lib/conversation/language";
import { callLocaleOptions } from "@/lib/content/call-locales";
import { languageToLocale, localeToLanguage, type Locale } from "@/lib/content/locales";
import { useAppState } from "@/lib/client/use-app-state";
import { SaharaVoice } from "@/lib/client/voice";
import { cn } from "@/lib/utils";
import { CONDITIONS, formatPhone, validateElder, type FieldErrors } from "@/lib/validation";
import type { Condition, ElderInput } from "@/lib/types";
import { isEnglishUi, uiStatusTagKey } from "@/lib/i18n";
import { canonicalizeDemoElderFields, localizeDemoElderFields } from "@/lib/i18n/persona-display";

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
  salutation: "Papa ji",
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
  const { locale, pick, t } = useI18n();
  /** Validation messages are bilingual ("Hinglish · English"); show the half for the active language. */
  const fieldError = (msg?: string) => (msg ? (msg.includes(" · ") ? msg.split(" · ")[isEnglishUi(locale) ? 1 : 0] : msg) : undefined);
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
    const localized =
      e.isDemo && !isEnglishUi(locale)
        ? localizeDemoElderFields(locale, {
            name: e.name,
            salutation: e.salutation,
            city: e.city,
            familyName: e.familyName,
          })
        : null;
    const next: ElderInput = {
      name: localized?.name ?? e.name,
      salutation: localized?.salutation ?? e.salutation,
      phone: formatPhone(e.phone),
      language: e.language,
      callLocale: e.callLocale ?? languageToLocale(e.language),
      callTime: e.callTime,
      condition: e.condition,
      city: localized?.city ?? e.city,
      familyName: localized?.familyName ?? e.familyName,
      familyRelation: e.familyRelation,
      familyWhatsapp: formatPhone(e.familyWhatsapp),
    };
    // Populate the form once from the loaded profile.
    setForm(next);
    setCustomSalutation(!SALUTATIONS.some((s) => s.roman === e.salutation));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load server profile once; locale-specific labels are cosmetic for demo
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
    const toValidate =
      data?.elder.isDemo && !isEnglishUi(locale)
        ? { ...form, ...canonicalizeDemoElderFields(locale, form) }
        : form;
    const { value, errors: found } = validateElder(toValidate);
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
        throw new Error(json.error ?? pick("Could not save", "सेव नहीं हुआ"));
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
        <Loader2 className="size-8 animate-spin text-muted-foreground" aria-label={pick("Loading", "लोड हो रहा है")} />
      </div>
    );
  }
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{pick("Could not load the profile", "प्रोफ़ाइल नहीं खुली")}</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={() => refresh()} className="h-11 px-4 text-base">
            {pick("Try again", "फिर कोशिश करें")}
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
            <CardTitle className="text-xl">{pick("Your details", "आपकी जानकारी")}</CardTitle>
            <CardDescription className="text-base">
              {pick(
                "Next, Sahara will call this number every morning. Today: the call runs in this app.",
                "आगे चलकर सहारा इसी नंबर पर रोज़ सुबह कॉल करेगी। आज: कॉल इसी ऐप में।",
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <Field id="field-name" label={pick("Name", "नाम")} error={fieldError(errors.name)}>
              <Input
                id="field-name"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder={pick("e.g. Shyam Sundar Prasad", "जैसे श्याम सुंदर प्रसाद")}
                className={inputClass}
                aria-invalid={!!errors.name}
                autoComplete="name"
              />
            </Field>
            <Field id="field-salutation" label={pick("How should Sahara address you?", "सहारा आपको क्या कहकर बुलाए?")} error={fieldError(errors.salutation)}>
              <div id="field-salutation" tabIndex={-1}>
                <Chips
                  label={pick("Salutation", "संबोधन")}
                  value={customSalutation ? "__custom" : form.salutation}
                  options={[
                    ...SALUTATIONS.slice(0, 8).map((s) => ({ value: s.roman, primary: isEnglishUi(locale) ? s.roman : s.deva })),
                    { value: "__custom", primary: pick("Other", "अन्य") },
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
                  placeholder={pick("e.g. Nanaji, Bade Papa, Masi ji", "जैसे नानाजी, बड़े पापा, मासी जी")}
                  className={cn(inputClass, "mt-2")}
                  aria-label={pick("Custom salutation", "अपना संबोधन")}
                />
              )}
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="field-phone"
                label={pick("Phone number", "फ़ोन नंबर")}
                hint={pick("Next: keypad phones too · आगे: कीपैड फ़ोन पर भी", "आगे: कीपैड फ़ोन पर भी · Next: keypad phones too")}
                error={fieldError(errors.phone)}
              >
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
              <Field id="field-city" label={pick("City", "शहर")} hint={pick("Optional", "वैकल्पिक")}>
                <Input id="field-city" value={form.city} onChange={(e) => set("city", e.target.value)} placeholder={pick("e.g. Jamshedpur", "जैसे जमशेदपुर")} className={inputClass} />
              </Field>
            </div>
            <Field id="field-language" label={pick("Language Sahara speaks", "सहारा किस भाषा में बोले")} error={fieldError(errors.language)}>
              <div id="field-language" tabIndex={-1} className="flex flex-wrap gap-2" role="radiogroup" aria-label={pick("Language", "भाषा")}>
                {callLocaleOptions({ simulator: true }).map((opt) => {
                  const selected = (form.callLocale ?? languageToLocale(form.language)) === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={!opt.selectable}
                      onClick={() => {
                        const loc = opt.id as Locale;
                        set("callLocale", loc);
                        set("language", localeToLanguage(loc));
                      }}
                      className={cn(
                        "flex min-h-12 flex-col items-start rounded-2xl px-4 py-2 text-left text-base ring-1 transition-colors",
                        selected ? "bg-primary text-primary-foreground ring-primary" : "bg-card ring-border hover:bg-muted",
                        !opt.selectable && "opacity-50",
                      )}
                    >
                      <span className="font-semibold leading-tight">{opt.native}</span>
                      <span className="text-sm opacity-80">{t(uiStatusTagKey(opt.id))}</span>
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field id="field-callTime" label={pick("Daily call time", "रोज़ कॉल का समय")} error={fieldError(errors.callTime)}>
              <Input
                id="field-callTime"
                type="time"
                value={form.callTime}
                onChange={(e) => set("callTime", e.target.value)}
                className={cn(inputClass, "max-w-48")}
                aria-invalid={!!errors.callTime}
              />
            </Field>
            <Field id="field-condition" label={pick("What are you recovering from?", "किस तकलीफ़ के लिए कसरत?")} error={fieldError(errors.condition)}>
              <div id="field-condition" tabIndex={-1}>
                <Chips<Condition>
                  label={pick("Condition", "तकलीफ़")}
                  value={form.condition}
                  options={CONDITIONS.map((c) => ({
                    value: c,
                    primary: isEnglishUi(locale) ? CONDITION_LABELS[c].en : CONDITION_LABELS[c].hi,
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
            <CardTitle className="text-xl">{pick("Family", "परिवार")}</CardTitle>
            <CardDescription className="text-base">{pick("Who gets the daily WhatsApp update and urgent alerts?", "रोज़ का WhatsApp अपडेट और ज़रूरी अलर्ट किसे जाए?")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field id="field-familyName" label={pick("Family member's name", "परिवार के सदस्य का नाम")} hint={pick("Optional", "वैकल्पिक")}>
                <Input id="field-familyName" value={form.familyName} onChange={(e) => set("familyName", e.target.value)} placeholder={pick("e.g. Rohit Prasad", "जैसे रोहित प्रसाद")} className={inputClass} />
              </Field>
              <Field id="field-familyRelation" label={pick("Relation", "रिश्ता")} hint={pick("Optional, e.g. son, daughter", "वैकल्पिक, जैसे बेटा, बेटी")}>
                <Input
                  id="field-familyRelation"
                  value={form.familyRelation}
                  onChange={(e) => set("familyRelation", e.target.value)}
                  placeholder={pick("e.g. Son", "जैसे बेटा")}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field id="field-familyWhatsapp" label={pick("Family WhatsApp number", "परिवार का WhatsApp नंबर")} error={fieldError(errors.familyWhatsapp)}>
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
            <CardTitle className="text-lg">{pick("Opening line", "पहली बात")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="rounded-2xl bg-secondary p-3 text-base text-secondary-foreground">
              &ldquo;Namaste {form.salutation || "…"}, main Sahara bol rahi hoon. Aaj ke 10 minute ki kasrat karein?&rdquo;
            </p>
            <Button type="button" variant="outline" className="h-11 w-full text-base" onClick={previewGreeting}>
              <Volume2 aria-hidden /> {pick("Hear it", "सुनिए")}
            </Button>
          </CardContent>
        </Card>
        {serverError && (
          <p className="rounded-2xl bg-red-50 p-3 text-red-800 ring-1 ring-red-200" role="alert">
            {serverError}
          </p>
        )}
        {saved && (
          <div className="rounded-2xl bg-[#E6F2EF] p-4 text-[#0B5F4F] ring-1 ring-[#0D7C66]/20" role="status">
            <p className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="size-5" aria-hidden /> {pick("Saved", "सेव हो गया")}
            </p>
            <p className="mt-1 text-sm">
              {pick(`Sahara will call ${form.salutation} daily at ${formatClock(form.callTime)}.`, `सहारा रोज़ ${formatClock(form.callTime)} पर ${form.salutation} को कॉल करेगी।`)}
            </p>
            <Link href="/elder/session?start=1" className={cn(buttonVariants(), "mt-3 h-12 w-full text-base")}>
              <Phone aria-hidden /> {pick("Start today's exercise", "आज की कसरत शुरू करें")}
            </Link>
          </div>
        )}
        <Button type="submit" className="h-14 w-full text-lg" disabled={saving}>
          {saving ? <Loader2 className="animate-spin" aria-hidden /> : <CheckCircle2 aria-hidden />}
          {pick("Save", "सेव करें")}
        </Button>
      </aside>
    </form>
  );
}
