import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Every test worker gets its own throwaway data dir, so no test can ever read or write
// the dev server's ./data/sahara.json. Tests that need a fixed store set DATA_DIR themselves.
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-vitest-"));
delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
