import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

describe("landing voice components", () => {
  it("ships hero audio clips referenced on the landing", () => {
    const root = path.join(process.cwd(), "public/audio");
    for (const file of [
      "hi-1av53ddjyw3.mp3",
      "hi-wd13dyvhds.mp3",
      "hi-u39e4nzrz.mp3",
      "hi-a1vio9xzno.mp3",
      "hi-h8x1g8dfnp.mp3",
      "hi-1v861r41848.mp3",
    ]) {
      expect(() => readFileSync(path.join(root, file))).not.toThrow();
    }
  });

  it("documents wordmark shirorekha styles in globals", () => {
    const css = readFileSync(path.join(process.cwd(), "src/app/globals.css"), "utf8");
    expect(css).toContain(".wordmark-deva::after");
    expect(css).toContain("prefers-reduced-motion");
  });
});