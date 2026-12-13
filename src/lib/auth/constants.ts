export const SESSION_COOKIE = "sahara_session";
export const DEMO_OTP = "123456";

/** Committed fallback; live mode must refuse boot if the env secret equals this. */
export const DEFAULT_SESSION_SECRET = "sahara-demo-session-secret-do-not-use-in-production";

/** Demo phones accept fixed OTP 123456 only in SAHARA_MODE=demo. */
export const DEMO_ELDER_PHONE = "+917892578216";
/** Previous seeded Papa ji number. Old store rows are migrated to DEMO_ELDER_PHONE; never dial this. */
export const LEGACY_DEMO_ELDER_PHONE = "+919800011001";
export const DEMO_FAMILY_PHONE = "+919800011002";

export const DEMO_ELDER = {
  phone: DEMO_ELDER_PHONE,
  name: "Shyam Sundar Prasad",
  label: "Elder · Papa ji",
  labelHi: "बुज़ुर्ग · पापा जी",
} as const;

export const DEMO_FAMILY = {
  phone: DEMO_FAMILY_PHONE,
  name: "Rohit Prasad",
  label: "Family · Rohit",
  labelHi: "परिवार · रोहित",
} as const;
/**
 * Stable ids for the demo accounts, so "Reset demo" (or a server restart that reseeds)
 * never invalidates the session cookie of someone who is signed in as Papa ji or Rohit.
 */
export const DEMO_IDS = {
  elder: "demo-elder-papa-ji",
  elderUser: "demo-user-elder",
  familyUser: "demo-user-family",
  familyLink: "demo-link-rohit-papa-ji",
} as const;

/** Signed list of the accounts used in this browser; survives logout so serverless instances can rehydrate them. */
export const ACCOUNTS_COOKIE = "sahara_accounts";
