import { describe, expect, it } from "vitest";
import type { ExerciseTag } from "@/v3/contracts";
import { EXERCISE_LIBRARY, PROGRAM_KINDS } from "@/v3/programs/library";

const VALID_TAGS: ExerciseTag[] = [
  "seated",
  "standing",
  "load_bearing",
  "balance",
  "breathing",
  "walking",
  "hand",
  "speech",
  "overhead",
  "lying",
];

describe("exercise library", () => {
  it("has unique ids and review note", () => {
    const ids = EXERCISE_LIBRARY.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const ex of EXERCISE_LIBRARY) {
      expect(ex.reviewNote.toLowerCase()).toContain("clinician review");
    }
  });

  it("covers every program kind with at least three moves", () => {
    for (const kind of PROGRAM_KINDS) {
      const count = EXERCISE_LIBRARY.filter((e) => e.kinds.includes(kind)).length;
      expect(count, kind).toBeGreaterThanOrEqual(3);
    }
  });

  it("uses valid tags and bilingual names", () => {
    for (const ex of EXERCISE_LIBRARY) {
      expect(ex.name.en.length).toBeGreaterThan(0);
      expect(ex.name.hi.length).toBeGreaterThan(0);
      expect(ex.cue.en.length).toBeGreaterThan(0);
      expect(ex.cue.hi.length).toBeGreaterThan(0);
      for (const tag of ex.tags) {
        expect(VALID_TAGS).toContain(tag);
      }
    }
  });
});