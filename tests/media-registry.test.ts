import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CODE_MEDIA_IDS,
  getMediaAsset,
  mediaAlt,
  mediaPublicPath,
  MEDIA_MANIFEST,
} from "@/lib/media";

const ROOT = join(process.cwd(), "public/media");

describe("media registry", () => {
  it("every code asset id exists in manifest", () => {
    for (const id of CODE_MEDIA_IDS) {
      expect(getMediaAsset(id), id).toBeDefined();
    }
  });

  it("every manifest raster path exists on disk", () => {
    for (const asset of MEDIA_MANIFEST.assets) {
      if (asset.files) {
        for (const f of asset.files) {
          expect(existsSync(join(ROOT, f.path)), f.path).toBe(true);
        }
      }
      if (asset.vector) {
        expect(existsSync(join(ROOT, asset.vector)), asset.vector).toBe(true);
      }
      if (asset.path) {
        expect(existsSync(join(ROOT, asset.path)), asset.path).toBe(true);
      }
      if (asset.poster) {
        expect(existsSync(join(ROOT, asset.poster)), asset.poster).toBe(true);
      }
    }
  });

  it("ai_generated photos use illustrative alt prefixes", () => {
    for (const asset of MEDIA_MANIFEST.assets) {
      if (!asset.ai_generated) continue;
      expect(asset.alt.en.startsWith("Illustrative photo"), asset.id).toBe(true);
      expect(asset.alt.hi.startsWith("चित्रात्मक फ़ोटो"), asset.id).toBe(true);
    }
  });

  it("mediaAlt picks UI language with en fallback", () => {
    expect(mediaAlt("hero-16x9", "en-IN").startsWith("Illustrative photo")).toBe(true);
    expect(mediaAlt("hero-16x9", "hi").startsWith("चित्रात्मक फ़ोटो")).toBe(true);
    expect(mediaAlt("hero-16x9", "ta").startsWith("Illustrative photo")).toBe(true);
  });

  it("missing ids degrade without throwing", () => {
    expect(getMediaAsset("south-indian")).toBeUndefined();
    expect(mediaPublicPath("images/missing.webp")).toBe("/media/images/missing.webp");
  });

  it("code registry ids resolve raster files", () => {
    for (const id of CODE_MEDIA_IDS) {
      const a = getMediaAsset(id)!;
      if (a.kind === "video") {
        expect(a.path && existsSync(join(ROOT, a.path))).toBe(true);
      } else {
        expect(a.files?.length).toBeGreaterThan(0);
      }
    }
  });
});