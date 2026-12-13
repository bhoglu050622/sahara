export type FamilyNotificationPrefs = {
  morningSummary: boolean;
  safetyInstant: boolean;
  weeklySunday: boolean;
  bahutStopsAndMessages: boolean;
};

export const DEFAULT_NOTIFICATION_PREFS: FamilyNotificationPrefs = {
  morningSummary: true,
  safetyInstant: true,
  weeklySunday: true,
  bahutStopsAndMessages: true,
};

const STORAGE_KEY = "sahara-v4-family-notification-prefs";

export function loadNotificationPrefs(): FamilyNotificationPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_NOTIFICATION_PREFS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_NOTIFICATION_PREFS };
    const parsed = JSON.parse(raw) as Partial<FamilyNotificationPrefs>;
    return { ...DEFAULT_NOTIFICATION_PREFS, ...parsed };
  } catch {
    return { ...DEFAULT_NOTIFICATION_PREFS };
  }
}

export function saveNotificationPrefs(prefs: FamilyNotificationPrefs): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}

export function prefsEqual(a: FamilyNotificationPrefs, b: FamilyNotificationPrefs): boolean {
  return (
    a.morningSummary === b.morningSummary &&
    a.safetyInstant === b.safetyInstant &&
    a.weeklySunday === b.weeklySunday &&
    a.bahutStopsAndMessages === b.bahutStopsAndMessages
  );
}

export function maskIndianPhone(e164: string): string {
  const digits = e164.replace(/\D/g, "").slice(-10);
  if (digits.length !== 10) return e164;
  return `+91 ${digits.slice(0, 2)}••• ••${digits.slice(8)}`;
}