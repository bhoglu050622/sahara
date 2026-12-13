"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAppState } from "@/lib/client/use-app-state";
import { useI18n } from "@/components/i18n-provider";
import { familySeed } from "@/lib/family/view-model";
import {
  PageTransition,
  PressSpring,
  Reveal,
  StaggerItem,
  StaggerList,
} from "@/components/ui/motion-primitives";
import { SettingsSubnav } from "@/components/pages/family-settings/settings-subnav";
import {
  DEFAULT_NOTIFICATION_PREFS,
  loadNotificationPrefs,
  prefsEqual,
  saveNotificationPrefs,
  type FamilyNotificationPrefs,
} from "@/components/pages/family-settings/settings-prefs";
import { DeleteDataDialog } from "@/components/pages/family-settings/delete-data-dialog";
import {
  CareTeamSection,
  ChannelsLinkRow,
  NotificationsSection,
  PapaJiSection,
  PrivacySection,
  ProfileSection,
  SafetySection,
} from "@/components/pages/family-settings/family-settings-sections";

const btnFocus = "rounded-btn focus-visible:outline-none focus-visible:shadow-focus";

export function FamilySettingsPage() {
  const { data, loading, error, refresh } = useAppState();
  const { locale } = useI18n();
  const saveButtonId = "family-settings-save";
  const [baseline, setBaseline] = useState<FamilyNotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [prefs, setPrefs] = useState<FamilyNotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    const loaded = loadNotificationPrefs();
    setBaseline(loaded);
    setPrefs(loaded);
    setHydrated(true);
  }, []);

  const dirty = hydrated && !prefsEqual(prefs, baseline);

  const patchPrefs = useCallback((patch: Partial<FamilyNotificationPrefs>) => {
    setPrefs((p) => ({ ...p, ...patch }));
    setSaveStatus("idle");
  }, []);

  const save = async () => {
    if (!dirty) return;
    setSaveStatus("saving");
    try {
      await new Promise((r) => setTimeout(r, 400));
      saveNotificationPrefs(prefs);
      setBaseline(prefs);
      setSaveStatus("saved");
      document.getElementById(saveButtonId)?.focus();
    } catch {
      setSaveStatus("error");
      document.getElementById(saveButtonId)?.focus();
    }
  };

  if (loading && !data) {
    return (
      <div className="mx-auto flex min-h-[40vh] w-full min-w-0 max-w-[1240px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-ink-3" aria-label="Loading settings" />
      </div>
    );
  }

  if (error || !data?.elder) {
    return (
      <div className="mx-auto max-w-lg px-2 py-16 text-center">
        <p className="text-lead text-ink" role="alert">
          Settings could not load.
        </p>
        <PressSpring
          type="button"
          onClick={() => void refresh()}
          className={`${btnFocus} mt-4 min-h-12 bg-terracotta px-6 text-body font-bold text-sheet`}
        >
          Try again
        </PressSpring>
      </div>
    );
  }

  const elder = data.elder;
  const familyName = data.user?.name ?? elder.familyName ?? familySeed.son.name;
  const familyCity = familySeed.son.city;
  const familyWhatsapp = elder.familyWhatsapp;

  return (
    <PageTransition>
      <div className="mx-auto w-full min-w-0 max-w-[1240px]">
        <header className="min-w-0">
          <h1 className="font-display text-h2 font-semibold tracking-tight text-ink sm:text-h2">Settings</h1>
          <p className="mt-2 max-w-2xl text-body text-ink-2">
            Safety, alerts, and profiles for {familySeed.son.name.split(" ")[0]} and Papa ji.
          </p>
          <p className="mt-1 font-[family-name:var(--font-mukta)] text-caption text-ink-3">
            सुरक्षा नियम · सूचनाएँ · परिवार प्रोफ़ाइल
          </p>
        </header>

        <div className="mt-8 grid min-w-0 gap-8 lg:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] lg:gap-10">
          <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            <SettingsSubnav />
          </aside>

          <div className="min-w-0 space-y-4">
            <StaggerList className="space-y-4">
              <StaggerItem>
                <ProfileSection
                  locale={locale}
                  familyName={familyName}
                  familyCity={familyCity}
                  familyWhatsapp={familyWhatsapp}
                />
              </StaggerItem>
              <StaggerItem>
                <PapaJiSection locale={locale} elder={elder} />
              </StaggerItem>
              <StaggerItem>
                <SafetySection
                  prefs={prefs}
                  onPrefChange={patchPrefs}
                  familyName={elder.familyName}
                  familyPhone={familyWhatsapp}
                />
              </StaggerItem>
              <StaggerItem>
                <NotificationsSection prefs={prefs} onPrefChange={patchPrefs} />
              </StaggerItem>
              <StaggerItem>
                <PrivacySection onDeleteClick={() => setDeleteOpen(true)} />
              </StaggerItem>
              <StaggerItem>
                <CareTeamSection />
              </StaggerItem>
              <StaggerItem>
                <Reveal>
                  <ChannelsLinkRow />
                </Reveal>
              </StaggerItem>
            </StaggerList>

            <div
              className="sticky bottom-0 z-10 -mx-1 flex min-w-0 flex-col gap-3 border-t border-rule bg-paper/95 px-1 py-4 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between"
              role="status"
              aria-live="polite"
            >
              <p className="text-caption text-ink-3">
                {saveStatus === "saved"
                  ? "Changes saved on this device."
                  : saveStatus === "error"
                    ? "Could not save — try again."
                    : dirty
                      ? "You have unsaved notification changes."
                      : "All notification preferences saved."}
              </p>
              <PressSpring
                id={saveButtonId}
                type="button"
                disabled={!dirty || saveStatus === "saving"}
                onClick={() => void save()}
                className={`${btnFocus} min-h-12 w-full min-w-[11rem] bg-terracotta px-8 text-body font-bold text-sheet disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto`}
              >
                {saveStatus === "saving" ? (
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="size-5 animate-spin" aria-hidden />
                    Saving…
                  </span>
                ) : (
                  "Save changes"
                )}
              </PressSpring>
            </div>
          </div>
        </div>
      </div>

      <DeleteDataDialog
        open={deleteOpen}
        elderLabel="Papa ji"
        onClose={() => setDeleteOpen(false)}
      />
    </PageTransition>
  );
}