import { isLatinMarketingUi, type UiLocale } from "./types";

/** Localised labels for the seeded demo profile (canonical Latin values stay in the store). */
const DEMO_SALUTATION: Record<string, Partial<Record<UiLocale, string>>> = {
  "Papa ji": { hi: "पापा जी", pa: "ਪਾਪਾ ਜੀ", "hi-Latn": "Papa ji", "en-IN": "Papa ji" },
};

const DEMO_ELDER_NAME: Record<string, Partial<Record<UiLocale, string>>> = {
  "Shyam Sundar Prasad": {
    hi: "श्याम सुंदर प्रसाद",
    pa: "ਸ਼ਿਆਮ ਸੁੰਦਰ ਪ੍ਰਸਾਦ",
    "hi-Latn": "Shyam Sundar Prasad",
    "en-IN": "Shyam Sundar Prasad",
  },
};

const DEMO_FAMILY_NAME: Record<string, Partial<Record<UiLocale, string>>> = {
  "Rohit Prasad": { hi: "रोहित प्रसाद", pa: "ਰੋਹਿਤ ਪ੍ਰਸਾਦ", "hi-Latn": "Rohit Prasad", "en-IN": "Rohit Prasad" },
  Rohit: { hi: "रोहित", pa: "ਰੋਹਿਤ", "hi-Latn": "Rohit", "en-IN": "Rohit" },
};

const DEMO_CITY: Record<string, Partial<Record<UiLocale, string>>> = {
  Ludhiana: {
    hi: "लुधियाना",
    pa: "ਲੁਧਿਆਣਾ",
    "hi-Latn": "Ludhiana",
    "en-IN": "Ludhiana",
  },
  "Indore (Vijay Nagar)": {
    hi: "लुधियाना",
    pa: "ਲੁਧਿਆਣਾ",
    "hi-Latn": "Ludhiana",
    "en-IN": "Ludhiana",
  },
};

function pickMap(map: Record<string, Partial<Record<UiLocale, string>>>, raw: string, ui: UiLocale): string {
  const row = map[raw];
  if (!row) return raw;
  return row[ui] ?? row["en-IN"] ?? row.hi ?? raw;
}

export function displaySalutation(ui: UiLocale, raw: string): string {
  return pickMap(DEMO_SALUTATION, raw, ui);
}

export function displayElderName(ui: UiLocale, raw: string): string {
  return pickMap(DEMO_ELDER_NAME, raw, ui);
}

export function displayFamilyName(ui: UiLocale, raw: string): string {
  return pickMap(DEMO_FAMILY_NAME, raw, ui);
}

export function displayCity(ui: UiLocale, raw: string): string {
  return pickMap(DEMO_CITY, raw, ui);
}

/** Family-facing daily call line — no “AM/PM” on Hindi/Punjabi UI. */
export function formatDailyCallTime(ui: UiLocale, hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(":");
  const h = parseInt(hRaw ?? "", 10);
  const m = parseInt(mRaw ?? "", 10);
  if (!Number.isFinite(h)) return hhmm;
  const mm = String(Number.isFinite(m) ? m : 0).padStart(2, "0");

  if (isLatinMarketingUi(ui)) {
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `Daily call at ${h12}:${mm} ${suffix}`;
  }
  if (ui === "pa") {
    return `ਰੋਜ਼ ਸਵੇਰੇ ${h}:${mm} ਵਜੇ`;
  }
  return `रोज़ सुबह ${h}:${mm} बजे`;
}

/** Shorter clock for elder home chips (24h-style labels in Indic UI). */
export function demoElderEntryLabel(ui: UiLocale): string {
  const sal = displaySalutation(ui, "Papa ji");
  if (isLatinMarketingUi(ui)) return `Elder · ${sal}`;
  if (ui === "pa") return `ਬੁਜ਼ੁਰਗ · ${sal}`;
  return `बुज़ुर्ग · ${sal}`;
}

/** When showing the demo elder profile in Indic UI, swap canonical seed strings for display. */
export function localizeDemoElderFields(
  ui: UiLocale,
  fields: { name: string; salutation: string; city?: string; familyName: string },
): typeof fields {
  if (isLatinMarketingUi(ui)) return fields;
  return {
    name: displayElderName(ui, fields.name),
    salutation: displaySalutation(ui, fields.salutation),
    city: fields.city ? displayCity(ui, fields.city) : fields.city,
    familyName: displayFamilyName(ui, fields.familyName),
  };
}

export function canonicalizeDemoElderFields(
  ui: UiLocale,
  fields: { name: string; salutation: string; city?: string; familyName: string },
): typeof fields {
  if (isLatinMarketingUi(ui)) return fields;
  const flip = (map: Record<string, Partial<Record<UiLocale, string>>>, value: string): string => {
    for (const [canonical, row] of Object.entries(map)) {
      if (row[ui] === value || row.hi === value || row["en-IN"] === value) return canonical;
    }
    return value;
  };
  return {
    name: flip(DEMO_ELDER_NAME, fields.name),
    salutation: flip(DEMO_SALUTATION, fields.salutation),
    city: fields.city ? flip(DEMO_CITY, fields.city) : fields.city,
    familyName: flip(DEMO_FAMILY_NAME, fields.familyName),
  };
}

export function demoFamilyEntryLabel(ui: UiLocale): string {
  const who = displayFamilyName(ui, "Rohit");
  if (isLatinMarketingUi(ui)) return `Family · ${who}`;
  if (ui === "pa") return `ਪਰਿਵਾਰ · ${who}`;
  return `परिवार · ${who}`;
}

export function formatClockForUi(ui: UiLocale, hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(":");
  const h = parseInt(hRaw ?? "", 10);
  const m = parseInt(mRaw ?? "", 10);
  if (!Number.isFinite(h)) return hhmm;
  const mm = String(Number.isFinite(m) ? m : 0).padStart(2, "0");
  if (isLatinMarketingUi(ui)) {
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${mm} ${suffix}`;
  }
  return `${h}:${mm}`;
}