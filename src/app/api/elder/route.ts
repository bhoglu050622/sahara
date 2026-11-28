import { readStore, updateStore } from "@/lib/server/store";
import { validateElder } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ elder: readStore().elder });
}

export async function PUT(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const { value, errors } = validateElder((body ?? {}) as Record<string, unknown>);
  if (!value) return Response.json({ error: "Please fix the highlighted fields", errors }, { status: 422 });
  const elder = updateStore((data) => {
    data.elder = { ...data.elder, ...value, updatedAt: new Date().toISOString() };
    return data.elder;
  });
  return Response.json({ elder });
}
