import { test, expect } from "../fixtures";
import { demoSession } from "./helpers";

test("no external font requests on app pages", async ({ page, request }) => {
  await demoSession(request, true);
  const external: string[] = [];
  page.on("request", (req) => {
    const u = req.url();
    if (/fonts\.googleapis|fonts\.gstatic/i.test(u)) external.push(u);
  });
  await page.goto("/app/dashboard.html?stage=1");
  await page.goto("/app/live.html?stage=1");
  expect(external).toEqual([]);
});