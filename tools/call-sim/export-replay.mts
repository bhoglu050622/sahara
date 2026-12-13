#!/usr/bin/env npx tsx
/**
 * Export L3 replay manifest from call-sim personas (offline engine).
 * Usage: npx tsx tools/call-sim/export-replay.mts [--persona chest-pain|hi]
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { HI_GOLDEN_UTTERANCES, personaSttScript } from "./personas";
import { buildSimulatedReplayManifest } from "../../src/lib/demo/replay-call";

const args = process.argv.slice(2);
const persona = args[args.indexOf("--persona") + 1] ?? "chest-pain";
const outDir = join(process.cwd(), "public/demo");
mkdirSync(outDir, { recursive: true });

function scriptForPersona(id: string): readonly string[] {
  if (id === "hi" || id === "happy") return HI_GOLDEN_UTTERANCES;
  return personaSttScript(id)
    .filter((l) => typeof l.final === "string" && l.final.length > 0)
    .map((l) => l.final as string);
}

const scenario = persona === "chest-pain" ? "red-flag-stop" : "golden-hindi";
const manifest = buildSimulatedReplayManifest(scriptForPersona(persona), { persona, scenario });
manifest.generatedAt = new Date().toISOString();

const jsonPath = join(outDir, "replay-call.json");
writeFileSync(jsonPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log(`wrote ${jsonPath} (${manifest.transcript.length} lines, ${manifest.durationMs} ms, redFlag=${manifest.endedWithRedFlag})`);