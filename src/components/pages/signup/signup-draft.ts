export const DRAFT_KEY = "sahara-signup-draft";

export type SignupDraft = {
  rohitName: string;
  rohitCity: string;
  rohitPhone: string;
  elderName: string;
  salutation: string;
  elderCity: string;
  elderPhone: string;
  language: string;
  callTime: string;
  emergency: string;
  note: string;
  consent: boolean;
};

export const EMPTY_DRAFT: SignupDraft = {
  rohitName: "Rohit Prasad",
  rohitCity: "Bengaluru",
  rohitPhone: "",
  elderName: "Shyam Sundar Prasad",
  salutation: "Papa ji",
  elderCity: "Indore",
  elderPhone: "",
  language: "hi",
  callTime: "07:15",
  emergency: "Rohit Prasad",
  note: "",
  consent: false,
};

const draftListeners = new Set<() => void>();

export function readDraftRaw() {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}

export function subscribeDraft(listener: () => void) {
  draftListeners.add(listener);
  return () => draftListeners.delete(listener);
}

export function writeDraft(next: SignupDraft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
  } catch {
    /* private mode */
  }
  draftListeners.forEach((listener) => listener());
}

export function parseDraft(raw: string): SignupDraft {
  if (!raw) return { ...EMPTY_DRAFT };
  try {
    return { ...EMPTY_DRAFT, ...(JSON.parse(raw) as Partial<SignupDraft>) };
  } catch {
    return { ...EMPTY_DRAFT };
  }
}

export function clearDraftStorage() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {
    /* ignore */
  }
}

type AuthError = { error?: string };

export async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as AuthError & { redirect?: string };
  return { res, data };
}

export function maskPhone(digits: string) {
  if (digits.length < 4) return digits;
  return `${digits.slice(0, 2)}••••${digits.slice(-4)}`;
}