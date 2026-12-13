import { randomUUID } from "node:crypto";
import type { Program } from "@/v3/contracts";
import { withV3Store, getRepo } from "@/v3/core/repo";
import { ensureProgramsSeed } from "@/v3/programs/seed-programs";
import {
  ProgramCreateSchema,
  ProgramPatchSchema,
  applyRepsPatch,
  normalizeExercises,
  normalizePainRules,
} from "@/v3/programs/validation";

export function listPrograms(elderId?: string): Program[] {
  return withV3Store((data) => {
    ensureProgramsSeed(data);
    const all = data.programs ?? [];
    return elderId ? all.filter((p) => p.elderId === elderId) : all;
  });
}

export function getProgram(id: string): Program | undefined {
  return withV3Store((data) => {
    ensureProgramsSeed(data);
    return data.programs?.find((p) => p.id === id);
  });
}

export function createProgram(raw: unknown): { ok: true; program: Program } | { ok: false; error: unknown } {
  const parsed = ProgramCreateSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.flatten() };
  const body = parsed.data;
  const program: Program = {
    id: randomUUID(),
    elderId: body.elderId,
    clinicianId: body.clinicianId,
    kind: body.kind,
    title: body.title,
    week: body.week,
    totalWeeks: body.totalWeeks,
    exercises: normalizeExercises(body.exercises),
    painRules: normalizePainRules(body.painRules),
    startDate: body.startDate,
    status: body.status ?? "active",
    updatedAt: new Date().toISOString(),
  };
  withV3Store((data) => {
    ensureProgramsSeed(data);
    data.programs!.push(program);
  });
  return { ok: true, program };
}

export function patchProgram(
  id: string,
  raw: unknown,
): { ok: true; program: Program } | { ok: false; error: unknown; status?: number } {
  const parsed = ProgramPatchSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.flatten() };
  const repo = getRepo();
  const existing = repo.program(id);
  if (!existing) return { ok: false, error: { message: "Not found" }, status: 404 };

  const body = parsed.data;
  const exercises = body.exercises
    ? applyRepsPatch(existing.exercises, normalizeExercises(body.exercises))
    : existing.exercises;

  const next: Program = {
    ...existing,
    ...body,
    exercises,
    painRules: body.painRules ? normalizePainRules(body.painRules) : existing.painRules,
    updatedAt: new Date().toISOString(),
  };

  withV3Store((data) => {
    const idx = data.programs!.findIndex((p) => p.id === id);
    if (idx >= 0) data.programs![idx] = next;
  });
  return { ok: true, program: next };
}