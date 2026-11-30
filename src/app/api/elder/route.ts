import { withStore } from "@/lib/server/store";
import { issueSession } from "@/lib/auth/issue-session";
import { currentUser } from "@/lib/auth/server-user";
import { elderForUser, getElder } from "@/lib/server/elders";
import { readStore, updateStore } from "@/lib/server/store";
import { validateElder } from "@/lib/validation";

export const dynamic = "force-dynamic";

async function handleGET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const elder = elderForUser(readStore(), user);
  if (!elder) return Response.json({ error: "No elder profile" }, { status: 404 });
  return Response.json({ elder });
}

async function handlePUT(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Forbidden" }, { status: 403 });
  if (user.role !== "elder" && user.role !== "family") return Response.json({ error: "Forbidden" }, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const { value, errors } = validateElder((body ?? {}) as Record<string, unknown>);
  if (!value) return Response.json({ error: "Please fix the highlighted fields", errors }, { status: 422 });

  const elder = updateStore((data) => {
    const linked = elderForUser(data, user);
    const target = user.role === "elder" ? getElder(data, user.elderId) : linked;
    if (!target) throw new Error("Profile missing");
    Object.assign(target, value, { updatedAt: new Date().toISOString() });
    return target;
  });
  await issueSession(user.id);
  return Response.json({ elder });
}

export const GET = withStore(handleGET);
export const PUT = withStore(handlePUT);
