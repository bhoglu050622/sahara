export const SESSION_COOKIE = "sahara_session";
export const DEMO_OTP = "123456";

/** One-tap demo logins (mock OTP always accepts any 6 digits). */
export const DEMO_ELDER_PHONE = "+919800011001";
export const DEMO_FAMILY_PHONE = "+919800011002";

export const DEMO_ELDER = {
  phone: DEMO_ELDER_PHONE,
  name: "Shyam Sundar Prasad",
  label: "Elder · Taya ji",
  labelHi: "बुज़ुर्ग · ताया जी",
} as const;

export const DEMO_FAMILY = {
  phone: DEMO_FAMILY_PHONE,
  name: "Rohit Prasad",
  label: "Family · Rohit",
  labelHi: "परिवार · रोहित",
} as const;
/**
 * Stable ids for the demo accounts, so "Reset demo" (or a server restart that reseeds)
 * never invalidates the session cookie of someone who is signed in as Taya ji or Rohit.
 */
export const DEMO_IDS = {
  elder: "demo-elder-taya-ji",
  elderUser: "demo-user-elder",
  familyUser: "demo-user-family",
  familyLink: "demo-link-rohit-taya-ji",
} as const;

/** Signed list of the accounts used in this browser; survives logout so serverless instances can rehydrate them. */
export const ACCOUNTS_COOKIE = "sahara_accounts";
