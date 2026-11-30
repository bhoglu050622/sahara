import { withStore } from "@/lib/server/store";
import { currentUser } from "@/lib/auth/server-user";
import { elderForUser, linkedEldersForFamily } from "@/lib/server/elders";
import { readStore } from "@/lib/server/store";

export const dynamic = "force-dynamic";

async function handleGET() {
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
