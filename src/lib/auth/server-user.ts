import { cookies } from "next/headers";
import { elderForUser, getUser } from "@/lib/server/elders";
import { flushStore, readStore, syncStore } from "@/lib/server/store";
import type { Elder, User } from "@/lib/types";
import { decodeAccounts, hydrateSnapshot } from "./account-snapshot";
import { ACCOUNTS_COOKIE } from "./constants";
import { parseSessionToken, SESSION_COOKIE } from "./session";

export function getSessionUserId(cookieHeader?: string): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${SESSION_COOKIE}=`));
  if (!match) return null;
  const token = decodeURIComponent(match.slice(SESSION_COOKIE.length + 1));
  return parseSessionToken(token)?.userId ?? null;
}

export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const session = parseSessionToken(token);
  const userId = session?.userId;
  if (!userId) return null;
  await syncStore();
  // Serverless instances don't share /tmp: rebuild this account here if this instance never saw it.
  try {
    hydrateSnapshot(session.acct);
    if (!getUser(readStore(), userId)) {
      const remembered = decodeAccounts(jar.get(ACCOUNTS_COOKIE)?.value).find((a) => a.user?.id === userId);
      hydrateSnapshot(remembered);
    }
  } catch (err) {
    console.warn("[sahara] could not rehydrate account:", (err as Error).message);
  }
  await flushStore();
  return getUser(readStore(), userId) ?? null;
}

export async function currentUserAndElder(): Promise<{ user: User; elder: Elder } | null> {
  const user = await currentUser();
  if (!user) return null;
  const elder = elderForUser(readStore(), user);
  if (!elder) return null;
  return { user, elder };
}