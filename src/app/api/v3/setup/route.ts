import { z } from "zod";
import { randomUUID } from "node:crypto";
import { withAuth } from "@/lib/server/with-auth";
import { updateStore } from "@/lib/server/store";
import type { SetupPayload, Weekday } from "@/v3/contracts";
import { mapSetupToElder, normalizePhone10, parseSetupTime12h } from "@/v3/core/setup-map";
import { getRepo } from "@/v3/core/repo";
import { resolveClinicianProgram } from "@/v3/programs/clinician-code";

export const dynamic = "force-dynamic";

const weekday = z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
const SetupSchema = z.object({
  rel: z.string().optional(),
  yname: z.string().min(1),
  ywa: z.string().min(10),
  callname: z.string().min(1),
  city: z.string().optional(),
  pphone: z.string().min(10),
  ptype: z.enum(["keypad", "smartphone"]),
  lang: z.enum(["hi", "pa", "en"]),
  time: z.string().min(1),
  days: z.array(weekday).min(1),
  q_heart: z.enum(["yes", "no"]).optional(),
  q_fall: z.enum(["yes", "no"]).optional(),
  q_joint: z.enum(["yes", "no"]).optional(),
  q_avoid: z.string().optional(),
  program: z.enum(["none", "physio"]).optional(),
  clinicianCode: z.string().optional(),
});

async function handlePOST(req: Request) {
  const raw = await req.json().catch(() => ({}));
  const parsed = SetupSchema.safeParse(raw);
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  const payload = parsed.data as SetupPayload;

  try {
    normalizePhone10(payload.ywa);
    normalizePhone10(payload.pphone);
    parseSetupTime12h(payload.time);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }

  const elderId = randomUUID();
  const { elder, ext } = mapSetupToElder(payload, elderId);

  updateStore((data) => {
    getRepo();
    data.elders.push(elder);
    data.elderExt = data.elderExt ?? {};
    const bound = resolveClinicianProgram(data, payload);
    if (bound.programId) ext.programId = bound.programId;
    data.elderExt[elderId] = ext;
  });

  const firstCallAt = new Date().toISOString();
  return Response.json({
    elderId,
    firstCallAt,
    summary: { callname: elder.name, family: elder.familyName, time: elder.callTime },
  });
}

export const POST = withAuth(handlePOST, { role: "family" });