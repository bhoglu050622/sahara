import { AsyncLocalStorage } from "node:async_hooks";
import { cookieSecure } from "@/lib/auth/cookie-secure";

export const SBX_COOKIE = "sbx";

type StoreContext = { sandboxId?: string };

const storage = new AsyncLocalStorage<StoreContext>();

export function runWithStoreContext<T>(ctx: StoreContext, fn: () => T): T {
  return storage.run(ctx, fn);
}

export function getSandboxId(): string | undefined {
  return storage.getStore()?.sandboxId;
}

/** Redis / on-disk namespace: base prefix, or base + sandbox clone. */
export function getStorePrefix(): string {
  const base = process.env.SAHARA_REDIS_PREFIX || "sahara:demo";
  const sbx = getSandboxId();
  return sbx ? `${base}:sbx:${sbx}` : base;
}

export function sbxCookieOptions() {
  return {
    name: SBX_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: cookieSecure(),
    path: "/",
    maxAge: 86_400,
  };
}