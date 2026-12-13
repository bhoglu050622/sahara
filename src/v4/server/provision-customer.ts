import "server-only";
import { dateKey } from "@/lib/dates";
import { ensureFamilyLink } from "@/lib/server/elders";
import { readStore, replaceStore, storageInfo, updateStore } from "@/lib/server/store";
import type { Elder, StoreData, User } from "@/lib/types";
import { DEFAULT_PAIN_RULES, type Clinician, type ElderExt, type Program } from "@/v3/contracts";
import { V3_IDS } from "@/v3/core/demo-ids";
import { CAST } from "@/v4/contracts";
import { DEMO_IDS } from "@/lib/auth/constants";

/** Real pilot family line (Rohit) and Papa ji elder line — same handset for OTP smoke tests. */
const PILOT_PHONE_PLACEHOLDER = "+919876543210";
/** Real numbers come only from env (SAHARA_PILOT_PHONE, else first SAHARA_ALLOWED_PHONES entry). */
const PILOT_PHONE =
  (process.env.SAHARA_PILOT_PHONE || (process.env.SAHARA_ALLOWED_PHONES ?? "").split(",")[0] || "").trim() ||
  PILOT_PHONE_PLACEHOLDER;
export const REAL_FAMILY_PHONE = PILOT_PHONE;
export const REAL_ELDER_PHONE = PILOT_PHONE;

export type ProvisionResult = {
  created: string[];
  updated: string[];
  familyUserId: string;
  elderId: string;
  clinicianId: string;
  programId: string;
};

function findFamilyUser(data: StoreData): User | undefined {
  return data.users.find((u) => u.role === "family" && u.phone === REAL_FAMILY_PHONE && u.id !== DEMO_IDS.familyUser);
}

function findElderByPhone(data: StoreData): Elder | undefined {
  return data.elders.find((e) => e.phone === REAL_ELDER_PHONE && e.id !== DEMO_IDS.elder);
}

/**
 * Idempotent, non-destructive upsert for the real customer cast in sahara.json.
 * Never deletes unrelated users, elders, or history.
 */
export function provisionRealCustomer(data: StoreData, now: Date = new Date()): ProvisionResult {
  const created: string[] = [];
  const updated: string[] = [];
  const today = dateKey(now);

  data.users ??= [];
  data.elders ??= [];
  data.familyLinks ??= [];
  data.clinicians ??= [];
  data.programs ??= [];
  data.elderExt ??= {};

  let familyUser = findFamilyUser(data);
  if (!familyUser) {
    familyUser = {
      id: CAST.son.id,
      name: CAST.son.name.en,
      phone: REAL_FAMILY_PHONE,
      role: "family",
      onboardingComplete: true,
      uiLocale: "hi",
      msgLocale: "hi",
      createdAt: now.toISOString(),
    };
    data.users.push(familyUser);
    created.push(`user:family:${familyUser.id}`);
  } else {
    familyUser.name = CAST.son.name.en;
    familyUser.onboardingComplete = true;
    familyUser.uiLocale = familyUser.uiLocale ?? "hi";
    updated.push(`user:family:${familyUser.id}`);
  }

  let elder = findElderByPhone(data);
  const elderId = elder?.id ?? CAST.elder.id;
  const elderPatch: Elder = {
    id: elderId,
    name: "Papa ji",
    salutation: CAST.elder.salutation.en,
    phone: REAL_ELDER_PHONE,
    age: CAST.elder.age,
    language: "hindi",
    callLocale: "hi",
    callTime: CAST.elder.callTime,
    condition: "knee_pain",
    city: `${CAST.elder.city} (home)`,
    familyName: CAST.son.name.en,
    familyRelation: `Son · ${CAST.son.city}`,
    familyWhatsapp: REAL_FAMILY_PHONE,
    whatsappOptIn: true,
    isDemo: false,
    updatedAt: now.toISOString(),
  };

  if (!elder) {
    data.elders.push(elderPatch);
    created.push(`elder:${elderId}`);
    elder = elderPatch;
  } else {
    Object.assign(elder, elderPatch);
    updated.push(`elder:${elderId}`);
  }

  ensureFamilyLink(data, { familyUserId: familyUser.id, elderId });

  let clinician = data.clinicians.find((c) => c.id === V3_IDS.clinician || c.name === CAST.physio.name.en);
  const clinicianPatch: Clinician = {
    id: V3_IDS.clinician,
    name: CAST.physio.name.en,
    nameHi: CAST.physio.name.hi,
    role: "physio",
    clinic: "Mehta Physio, Indore",
    code: "NEHA2026",
  };
  if (!clinician) {
    data.clinicians.push(clinicianPatch);
    clinician = clinicianPatch;
    created.push(`clinician:${clinicianPatch.id}`);
  } else {
    Object.assign(clinician, clinicianPatch);
    updated.push(`clinician:${clinician.id}`);
  }

  let program =
    data.programs.find((p) => p.elderId === elderId && p.status === "active") ??
    data.programs.find((p) => p.id === V3_IDS.program);
  const programPatch: Program = {
    id: program?.id ?? V3_IDS.program,
    elderId,
    clinicianId: clinician.id,
    kind: "post_surgery_knee",
    title: {
      en: "Knee recovery — week 3 of 6",
      hi: "Ghutna recovery — hafte 3, kul 6",
    },
    week: 3,
    totalWeeks: 6,
    exercises: [
      { exerciseId: "quad_set", reps: 10, sets: 2, holdSec: 5 },
      { exerciseId: "heel_slide", reps: 8, sets: 2 },
    ],
    painRules: DEFAULT_PAIN_RULES,
    startDate: program?.startDate ?? today,
    status: "active",
    updatedAt: now.toISOString(),
  };

  if (!program) {
    data.programs.push(programPatch);
    program = programPatch;
    created.push(`program:${program.id}`);
  } else {
    Object.assign(program, programPatch);
    updated.push(`program:${program.id}`);
  }

  const ext: ElderExt = {
    ...(data.elderExt[elderId] ?? {
      elderId,
      phoneType: "keypad",
      callLang: "hi",
      callTime: CAST.elder.callTime,
      callDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      city: CAST.elder.city,
      screening: { heart: false, fall: false, joint: true, avoid: "No high-impact jumps" },
      observes: [],
    }),
    programId: program.id,
  };
  if (!data.elderExt[elderId]) {
    data.elderExt[elderId] = ext;
    created.push(`elderExt:${elderId}`);
  } else {
    data.elderExt[elderId] = { ...data.elderExt[elderId], programId: program.id };
    updated.push(`elderExt:${elderId}`);
  }

  if (data.version < 3) data.version = 3;

  return {
    created,
    updated,
    familyUserId: familyUser.id,
    elderId,
    clinicianId: clinician.id,
    programId: program.id,
  };
}

export function provisionRealCustomerInStore(now: Date = new Date()): ProvisionResult {
  return updateStore((data) => provisionRealCustomer(data, now));
}

export function readProvisionSnapshot() {
  const data = readStore();
  const elders = data.elders.map((e) => ({
    id: e.id,
    name: e.name,
    salutation: e.salutation,
    phone: e.phone,
    language: e.language,
    callLocale: e.callLocale,
    isDemo: !!e.isDemo,
    familyWhatsapp: e.familyWhatsapp,
  }));
  const users = data.users.map((u) => ({
    id: u.id,
    name: u.name,
    phone: u.phone,
    role: u.role,
    onboardingComplete: u.onboardingComplete,
    elderId: u.elderId,
  }));
  const familyLinks = (data.familyLinks ?? []).map((l) => ({
    id: l.id,
    familyUserId: l.familyUserId,
    elderId: l.elderId,
  }));
  const clinicians = (data.clinicians ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    role: c.role,
    clinic: c.clinic,
    code: c.code,
  }));
  const programs = (data.programs ?? []).map((p) => ({
    id: p.id,
    elderId: p.elderId,
    clinicianId: p.clinicianId,
    status: p.status,
    week: p.week,
    totalWeeks: p.totalWeeks,
  }));
  return { elders, users, familyLinks, clinicians, programs };
}

export type ElderAdminPatch = {
  elderId: string;
  name?: string;
  language?: Elder["language"];
  phone?: string;
};

export function patchElderFields(data: StoreData, patch: ElderAdminPatch, now = new Date()): Elder {
  const elder = data.elders.find((e) => e.id === patch.elderId);
  if (!elder) throw new Error("elder_not_found");
  if (patch.name?.trim()) elder.name = patch.name.trim();
  if (patch.language) elder.language = patch.language;
  if (patch.phone?.trim()) elder.phone = patch.phone.trim();
  elder.updatedAt = now.toISOString();
  return elder;
}

export function runProvisionCli(): void {
  const data = readStore();
  const result = provisionRealCustomer(data);
  replaceStore(data);
  console.log(
    JSON.stringify({
      ok: true,
      file: storageInfo().file,
      ...result,
    }),
  );
}

const isProvisionCli =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  process.argv[1]?.replace(/\\/g, "/").includes("provision-customer");

if (isProvisionCli && process.argv.includes("--run")) {
  runProvisionCli();
}