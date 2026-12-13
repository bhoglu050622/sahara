import { z } from "zod";
import { withAuth, type AuthContext } from "@/lib/server/with-auth";
import { updateStore } from "@/lib/server/store";
import type { CallLang, PhoneType, Weekday } from "@/v3/contracts";

export const dynamic = "force-dynamic";

const PatchSchema = z.object({
  time: z.string().optional(),
  days: z.array(z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])).optional(),
  lang: z.enum(["hi", "pa", "en"]).optional(),
  phoneType: z.enum(["keypad", "smartphone"]).optional(),
  medicines: z.array(z.object({ id: z.string(), name: z.string(), time: z.string() })).optional(),
});

async function handlePATCH(request: Request, auth: AuthContext, ...rest: unknown[]) {
  const { id } = await (rest[0] as { params: Promise<{ id: string }> }).params;
  if (!auth.elderIds.includes(id) && auth.user.role !== "elder") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = PatchSchema.safeParse(await request.json().catch(() => ({})));
  if (!body.success) return Response.json({ error: body.error.flatten() }, { status: 400 });

  updateStore((data) => {
    const elder = data.elders.find((e) => e.id === id);
    if (!elder) return;
    if (body.data.time) elder.callTime = body.data.time;
    data.elderExt = data.elderExt ?? {};
    const ext = data.elderExt[id] ?? {
      elderId: id,
      phoneType: "keypad" as PhoneType,
      callLang: "hi" as CallLang,
      callDays: [] as Weekday[],
      screening: { heart: false, fall: false, joint: false },
      observes: [],
      medicines: [],
    };
    if (body.data.days) ext.callDays = body.data.days;
    if (body.data.lang) ext.callLang = body.data.lang;
    if (body.data.phoneType) ext.phoneType = body.data.phoneType;
    if (body.data.medicines) {
      ext.medicines = body.data.medicines.map((m) => ({
        id: m.id,
        name: m.name,
        spoken: { en: m.name, hi: m.name },
        time: m.time,
      }));
    }
    data.elderExt[id] = ext;
    elder.updatedAt = new Date().toISOString();
  });

  return Response.json({ ok: true, elderId: id });
}

export const PATCH = withAuth(handlePATCH, { role: ["family", "elder"] });