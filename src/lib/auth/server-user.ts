import { cookies } from "next/headers";
import { elderForUser, getUser } from "@/lib/server/elders";
import { readStore } from "@/lib/server/store";
import type { Elder, User } from "@/lib/types";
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
  const userId = parseSessionToken(token)?.userId;
  if (!userId) return null;
  return getUser(readStore(), userId) ?? null;
}

export async function currentUserAndElder(): Promise<{ user: User; elder: Elder } | null> {
  const user = await currentUser();
  if (!user) return null;
  const elder = elderForUser(readStore(), user);
  if (!elder) return null;
  return { user, elder };
}