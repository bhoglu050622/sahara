import { updateStore, withStore } from "@/lib/server/store";
import { apiError } from "@/v4/server/errors";
import {
  patchElderFields,
  provisionRealCustomerInStore,
  readProvisionSnapshot,
} from "@/v4/server/provision-customer";
import { requireAdminMutation, requireAdminSession } from "@/v4/server/rbac";
import { normalizeIndianPhone } from "@/lib/validation";
import type { Elder } from "@/lib/types";
import { z } from "zod";

export const dynamic = "force-dynamic";

export const GET = withStore(async (request: Request) => {
  const gate = await requireAdminSession(request);
  if (!gate.ok) return gate.response;
  return Response.json(readProvisionSnapshot(), { headers: { "Cache-Control": "no-store" } });
});

const elderPatchBody = z.object({
  elderId: z.string().min(1),
  name: z.string().min(1).max(120).optional(),
  language: z
    .enum(["hindi", "hinglish", "english", "bengali_hindi", "punjabi_hindi"])
    .optional(),
  phone: z.string().min(8).max(20).optional(),
});

export const PATCH = withStore(async (request: Request) => {
  const gate = await requireAdminMutation(request);
  if (!gate.ok) return gate.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("bad_body", "Invalid JSON", 400);
  }
  const parsed = elderPatchBody.safeParse(body);
  if (!parsed.success) return apiError("validation", "Invalid elder patch", 400);

  const phone = parsed.data.phone ? normalizeIndianPhone(parsed.data.phone.trim()) : undefined;
  if (parsed.data.phone && !phone) return apiError("validation", "Enter a valid Indian mobile number", 422);

  const elder = updateStore((data) =>
    patchElderFields(data, {
      elderId: parsed.data.elderId,
      name: parsed.data.name,
      language: parsed.data.language as Elder["language"] | undefined,
      phone: phone ?? undefined,
    }),
  );

  return Response.json({ elder: { id: elder.id, name: elder.name, phone: elder.phone, language: elder.language } });
});

export const POST = withStore(async (request: Request) => {
  const gate = await requireAdminMutation(request);
  if (!gate.ok) return gate.response;
  const result = provisionRealCustomerInStore();
  return Response.json({ ok: true, ...result });
});