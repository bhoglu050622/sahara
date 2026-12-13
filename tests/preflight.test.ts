import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("preflight CLI", () => {
  it("prints recommended rung for local target", () => {
    const r = spawnSync("npx", ["tsx", "scripts/preflight.mts", "--target=local"], {
      cwd: process.cwd(),
      encoding: "utf8",
      env: { ...process.env, SAHARA_MODE: "demo" },
    });
    expect(r.stdout).toMatch(/Recommended demo rung: L[0-3]/);
    expect(r.status).toBe(0);
  });

  it("exits red when live target without session secret", () => {
    const r = spawnSync("npx", ["tsx", "scripts/preflight.mts", "--target=live"], {
      cwd: process.cwd(),
      encoding: "utf8",
      env: { ...process.env, SAHARA_MODE: "demo", SAHARA_SESSION_SECRET: "" },
    });
    expect(r.stdout).toMatch(/Status: RED/);
    expect(r.status).toBe(1);
  });
});