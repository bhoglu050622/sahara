import { test, expect } from "../fixtures";
import { demoSession, waitForSahara } from "./helpers";

test.describe("Wispr dictation bridge", () => {
  test("stub mode shows Wispr key hint", async ({ page, request }) => {
    await demoSession(request, true);
    await page.route("**/api/v3/health", (route) =>
      route.fulfill({
        json: {
          ok: true,
          mode: "demo",
          telephony: "fake",
          providers: { wispr: { configured: false, stub: true } },
          stub: true,
        },
      }),
    );
    await page.goto("/app/dashboard.html?stage=1");
    await waitForSahara(page);
    await expect(page.locator("[data-dictate]")).toBeVisible();
    await page.locator("[data-dictate]").click();
    await expect(page.locator("[data-dictate-cap]")).toContainText(/Wispr key|टाइप/i);
  });

  test("wispr mode fills Ask field from mocked dictate", async ({ page, request }) => {
    await demoSession(request, true);
    await page.route("**/api/v3/health", async (route) => {
      const res = await route.fetch();
      const body = await res.json();
      await route.fulfill({
        json: {
          ...body,
          providers: { ...body.providers, wispr: { configured: true, stub: false } },
        },
      });
    });
    await page.route("**/api/v3/dictate", async (route) => {
      await route.fulfill({ json: { text: "How was his knee?", mode: "wispr" } });
    });
    await page.addInitScript(`
      navigator.mediaDevices.getUserMedia = async () => ({
        getTracks: () => [{ stop: () => undefined }],
      });
      window.AudioContext = function () {
        this.sampleRate = 48000;
        this.destination = {};
        this.createMediaStreamSource = () => ({ connect: () => undefined });
        this.createScriptProcessor = () => {
          const node = { connect: () => undefined, disconnect: () => undefined, onaudioprocess: null };
          setTimeout(() => {
            if (node.onaudioprocess) {
              node.onaudioprocess({ inputBuffer: { getChannelData: () => new Float32Array(8) } });
            }
          }, 0);
          return node;
        };
      };
    `);
    await page.goto("/app/dashboard.html?stage=1");
    await waitForSahara(page);
    await page.locator("[data-dictate]").click();
    await page.waitForTimeout(300);
    await page.locator("[data-dictate]").click();
    await expect(page.locator("[data-ask-form] input")).toHaveValue(/knee/i);
    await expect(page.locator("[data-dictate-cap]")).toContainText(/Wispr Flow/i);
  });
});