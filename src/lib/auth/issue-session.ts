import { cookies } from "next/headers";
import { ACCOUNTS_COOKIE } from "./constants";
import { decodeAccounts, encodeAccounts, mergeAccounts, snapshotFor } from "./account-snapshot";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from "./session";
import { readStore } from "@/lib/server/store";

/** Sets the session cookie (with the account snapshot) and remembers the account in this browser. */
export async function issueSession(userId: string): Promise<string | null> {
  const data = readStore();
  const user = data.users.find((u) => u.id === userId);
  if (!user) return null;
  const snap = snapshotFor(data, userId);
  const token = createSessionToken(user.id, user.role, user.onboardingComplete, 14, snap);
  const jar = await cookies();
  jar.set({ ...sessionCookieOptions(), name: SESSION_COOKIE, value: token });
  if (snap) {
    const list = mergeAccounts(decodeAccounts(jar.get(ACCOUNTS_COOKIE)?.value), snap);
    jar.set({
      ...sessionCookieOptions(400 * 86_400),
      name: ACCOUNTS_COOKIE,
      value: encodeAccounts(list),
    });
  }
  return token;
}

export async function rememberedAccounts() {
  const jar = await cookies();
  return decodeAccounts(jar.get(ACCOUNTS_COOKIE)?.value);
}
