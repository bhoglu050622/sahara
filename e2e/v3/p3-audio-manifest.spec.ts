import { test, expect } from "../fixtures";
import fs from "node:fs";
import path from "node:path";

const REQUIRED_PROMPTS = [
  "greeting.open",
  "exercise.intro",
  "count.tick",
  "alert.stop_now",
  "praise.shabash",
  "session.complete",
];

test.describe("P3 audio clips", () => {
  test("hi/pa manifest prompts are real mp3 (>4KB)", async ({ request }) => {
    for (const lang of ["hi", "pa"] as const) {
      const manifestPath = path.join(process.cwd(), "public/clips", lang, "manifest.json");
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
        entries: Record<string, { mp3: string }>;
      };
      for (const id of REQUIRED_PROMPTS) {
        expect(manifest.entries[id], lang + " missing " + id).toBeTruthy();
        const res = await request.get("/clips/" + lang + "/" + id + ".mp3");
        expect(res.ok()).toBeTruthy();
        const buf = await res.body();
        expect(buf.length).toBeGreaterThan(4 * 1024);
      }
    }
  });

  test("manifest-p3.json clips when present", async ({ request }) => {
    const p3Path = path.join(process.cwd(), "public/audio/manifest-p3.json");
    if (!fs.existsSync(p3Path)) {
      test.skip(true, "public/audio/manifest-p3.json not merged (U2)");
    }
    const manifest = JSON.parse(fs.readFileSync(p3Path, "utf8")) as {
      clips?: Array<{ promptId: string; lang?: string }>;
    };
    const clips = manifest.clips ?? [];
    test.skip(clips.length === 0, "manifest-p3 empty");
    for (const c of clips.slice(0, 12)) {
      const lang = c.lang ?? "hi";
      const res = await request.get("/clips/" + lang + "/" + c.promptId + ".mp3");
      expect(res.ok()).toBeTruthy();
      const buf = await res.body();
      expect(buf.length).toBeGreaterThan(4 * 1024);
    }
  });
});