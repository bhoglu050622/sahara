import fs from "node:fs";
import path from "node:path";
import { test, expect } from "./fixtures";

type Manifest = {
  assets: { id: string; files?: { path: string }[]; path?: string; poster?: string; vector?: string | null }[];
};

function filesOf(a: Manifest["assets"][number]): string[] {
  const out = (a.files ?? []).map((f) => f.path);
  for (const p of [a.path, a.poster]) if (p) out.push(p);
  return out;
}
const manifest = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "public/media/manifest.json"), "utf8"),
) as Manifest;

const TYPES: Record<string, RegExp> = {
  avif: /image\/avif/,
  webp: /image\/webp/,
  jpg: /image\/jpeg/,
  svg: /image\/svg\+xml/,
  mp4: /video\/mp4/,
};

test("every manifest file is served to anonymous visitors with the right content type", async ({ request }) => {
  const bad: string[] = [];
  for (const asset of manifest.assets) {
    for (const file of filesOf(asset)) {
      const res = await request.get(`/media/${file}`, { maxRedirects: 0 });
      const ext = file.split(".").pop() ?? "";
      const ct = res.headers()["content-type"] ?? "";
      if (res.status() !== 200 || (TYPES[ext] && !TYPES[ext].test(ct))) bad.push(`${file} → ${res.status()} ${ct}`);
    }
  }
  expect(bad, bad.join("\n")).toEqual([]);
});

test("landing images actually decode (no broken images)", async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 600) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(500);
    const broken = await page.evaluate(() =>
      [...document.querySelectorAll("img")]
        .filter((i) => i.getAttribute("loading") !== "lazy" || i.complete)
        .filter((i) => i.complete && i.naturalWidth === 0)
        .map((i) => i.currentSrc || i.src),
    );
    expect(broken, `broken at ${width}px: ${broken.join(", ")}`).toEqual([]);
  }
});
