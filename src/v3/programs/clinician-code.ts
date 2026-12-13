import type { Clinician, SetupPayload } from "@/v3/contracts";
import type { StoreData } from "@/lib/types";

export function findClinicianByCode(data: StoreData, code?: string): Clinician | undefined {
  if (!code?.trim()) return undefined;
  const normalized = code.trim().toUpperCase();
  return (data.clinicians ?? []).find((c) => c.code.toUpperCase() === normalized);
}

export function resolveClinicianProgram(
  data: StoreData,
  payload: SetupPayload,
): { clinician?: Clinician; programId?: string } {
  if (payload.program !== "physio") return {};
  const clinician = findClinicianByCode(data, payload.clinicianCode);
  if (!clinician) return {};
  const program = (data.programs ?? []).find((p) => p.clinicianId === clinician.id && p.status === "active");
  return { clinician, programId: program?.id };
}