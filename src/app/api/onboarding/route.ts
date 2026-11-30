import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { currentUser } from "@/lib/auth/server-user";
import { createSessionToken, sessionCookieOptions, SESSION_COOKIE } from "@/lib/auth/session";
import { ensureFamilyLink } from "@/lib/server/elders";
import { readStore, updateStore } from "@/lib/server/store";
import type { Condition, Language } from "@/lib/types";
import { normalizePhone } from "@/lib/auth/otp";

export const dynamic = "force-dynamic";

const PLACEHOLDER_FAMILY_NAME = "Family";
const PLACEHOLDER_FAMILY_WHATSAPP = "+919000000000";

function refreshSession(userId: string) {
  const u = readStore().users.find((x) => x.id === userId);
  if (!u) return;
  return createSessionToken(u.id, u.role, u.onboardingComplete);
}

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  if (user.role === "elder") {
    const updated = updateStore((data) => {
      const u = data.users.find((x) => x.id === user.id);
      if (!u) throw new Error("User missing");

      let elder = data.elders.find((e) => e.id === u.elderId);
      if (!elder) {
        elder = {
          id: randomUUID(),
          name: String(body.name ?? u.name),
          salutation: String(body.salutation ?? "ji"),
          // The sign-up phone is the number Sahara calls unless the form gave another one.
          phone: body.phone ? normalizePhone(String(body.phone)) : u.phone,
          age: Number(body.age ?? 70),
          language: (body.language as Language) ?? "hindi",
          callTime: String(body.callTime ?? "07:30"),
          condition: (body.condition as Condition) ?? "knee_pain",
          doctorLimits: String(body.doctorLimits ?? ""),
          whatsappOptIn: body.whatsappOptIn !== false,
          city: String(body.city ?? ""),
          familyName: String(body.familyName || PLACEHOLDER_FAMILY_NAME),
          familyRelation: String(body.familyRelation ?? "Family member"),
          familyWhatsapp: body.familyWhatsapp ? normalizePhone(String(body.familyWhatsapp)) : PLACEHOLDER_FAMILY_WHATSAPP,
          updatedAt: new Date().toISOString(),
        };
        data.elders.push(elder);
        u.elderId = elder.id;
      } else {
        Object.assign(elder, {
          name: String(body.name ?? elder.name),
          salutation: String(body.salutation ?? elder.salutation),
          phone: body.phone ? normalizePhone(String(body.phone)) : elder.phone,
          age: Number(body.age ?? elder.age ?? 70),
          language: (body.language as Language) ?? elder.language,
          callTime: String(body.callTime ?? elder.callTime),
          condition: (body.condition as Condition) ?? elder.condition,
          doctorLimits: String(body.doctorLimits ?? elder.doctorLimits ?? ""),
          whatsappOptIn: body.whatsappOptIn !== false,
          city: String(body.city ?? elder.city),
          familyWhatsapp: body.familyWhatsapp ? normalizePhone(String(body.familyWhatsapp)) : elder.familyWhatsapp,
          familyName: body.familyName ? String(body.familyName) : elder.familyName,
          updatedAt: new Date().toISOString(),
        });
      }

      if (body.familyPhone) {
        elder!.familyWhatsapp = normalizePhone(String(body.familyPhone));
      }

      const inviteCode = String(Math.floor(100000 + Math.random() * 900000));
      data.invites = data.invites.filter((i) => i.elderId !== elder!.id);
      data.invites.push({
        code: inviteCode,
        elderId: elder!.id,
        elderUserId: u.id,
        createdAt: new Date().toISOString(),
      });

      u.onboardingComplete = true;
      u.name = elder!.name;
      return { elder, inviteCode, user: u };
    });

    const token = refreshSession(user.id);
    if (token) {
      const jar = await cookies();
      jar.set({ ...sessionCookieOptions(), name: SESSION_COOKIE, value: token });
    }
    return Response.json({ ...updated, redirect: "/elder" });
  }

  // Family onboarding: link by invite code
  const code = String(body.inviteCode ?? "").trim();
  if (!code) return Response.json({ error: "Invite code required" }, { status: 400 });

  const invite = readStore().invites.find((i) => i.code === code);
  if (!invite) return Response.json({ error: "Invalid invite code" }, { status: 400 });

  const updated = updateStore((data) => {
    ensureFamilyLink(data, { familyUserId: user.id, elderId: invite.elderId });
    const u = data.users.find((x) => x.id === user.id);
    if (u) {
      u.onboardingComplete = true;
      u.name = String(body.name ?? u.name);
    }
    const elder = data.elders.find((e) => e.id === invite.elderId);
    // An elder who signed up alone has placeholder family details; the first family member
    // to link becomes the WhatsApp recipient so alerts reach a real person.
    if (elder && u && (elder.familyName === PLACEHOLDER_FAMILY_NAME || elder.familyWhatsapp === PLACEHOLDER_FAMILY_WHATSAPP)) {
      elder.familyName = u.name;
      elder.familyWhatsapp = u.phone;
      elder.updatedAt = new Date().toISOString();
    }
    return { elder, user: u };
  });

  const token = refreshSession(user.id);
  if (token) {
    const jar = await cookies();
    jar.set({ ...sessionCookieOptions(), name: SESSION_COOKIE, value: token });
  }
  return Response.json({ ...updated, redirect: "/family" });
}