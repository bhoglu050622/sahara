import { DEMO_ELDER_PHONE } from "@/lib/auth/constants";
import { getSaharaEnv } from "@/lib/env";
import type { User } from "@/lib/types";

/** Demo physio session logs in as the elder phone; allow that account to edit programs in demo mode. */
export function canWritePrograms(user: User): boolean {
  if (getSaharaEnv().mode !== "demo") return false;
  return user.phone === DEMO_ELDER_PHONE || user.phone === "+919800011003";
}