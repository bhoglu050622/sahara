export type { UiLocale } from "@/lib/types";

export const UI_LOCALE_COOKIE = "sahara_ui_locale";

export const REGIONAL_LANGUAGES = [
  { id: "mr", hi: "मराठी", en: "Marathi" },
  { id: "bn", hi: "বাংলা", en: "Bengali" },
  { id: "ta", hi: "தமிழ்", en: "Tamil" },
  { id: "te", hi: "తెలుగు", en: "Telugu" },
  { id: "gu", hi: "ગુજરાતી", en: "Gujarati" },
  { id: "kn", hi: "ಕನ್ನಡ", en: "Kannada" },
  { id: "pa", hi: "ਪੰਜਾਬੀ", en: "Punjabi" },
] as const;