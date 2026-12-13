import { withStore } from "@/lib/server/store";
import { cookies } from "next/headers";
import { parseSessionToken } from "@/lib/auth/session";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { currentUser } from "@/lib/auth/server-user";
import { elderForUser, linkedEldersForFamily } from "@/lib/server/elders";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handleGET() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!parseSessionToken(token)) return Response.json({ user: null });
  const user = await currentUser();
  if (!user) return Response.json({ user: null });
  const data = readStore();
  const elder = elderForUser(data, user);
  const linked = user.role === "family" ? linkedEldersForFamily(data, user.id) : elder ? [elder] : [];
  return Response.json({
    user,
    elder: elder ?? null,
    linkedElders: linked,
  });
}

export const GET = withStore(handleGET);