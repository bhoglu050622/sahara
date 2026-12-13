import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { middleware } from "@/middleware";
import { I18nProvider } from "@/components/i18n-provider";

const navigation = vi.hoisted(() => ({ path: "/family" }));
vi.mock("next/navigation", () => ({
  usePathname: () => navigation.path,
  useRouter: () => ({}),
}));

const request = (path: string) => middleware(new NextRequest(`https://sahara.test${path}`));

describe("Hydrogen route boundaries", () => {
  it.each(["/missing", "/unknown/nested", "/family-news", "/admin"])("lets Next resolve %s", async (path) => {
    const { headers } = await request(path);
    expect(headers.get("location")).toBeNull();
    expect(headers.get("x-middleware-next")).toBe("1");
  });

  it.each(["/family", "/family/settings/integrations", "/elder", "/elder/history", "/onboarding", "/call"])(
    "retains sign-in for %s", async (path) => {
      const { headers } = await request(path);
      const login = new URL(headers.get("location")!);
      expect(login.pathname).toBe("/login");
      expect(login.searchParams.get("next")).toBe(path);
    },
  );

  it.each(["/api/state", "/api/admin/providers"])("keeps %s private", async (path) => {
    expect((await request(path)).status).toBe(401);
  });

  it("offers a route home on the custom 404", async () => {
    const { default: NotFound } = await import("@/app/not-found");
    const html = renderToStaticMarkup(h(NotFound));
    expect(html).toContain("404");
    expect(html).toContain('href="/"');
  });
});

describe("Hydrogen shells", () => {
  it("selects Integrations, not Settings, and keeps every family destination", async () => {
    const { FamilyShell } = await import("@/components/family/family-shell");
    navigation.path = "/family/settings/integrations";
    const html = renderToStaticMarkup(h(I18nProvider, {
      initialLocale: "en-IN", children: h(FamilyShell, { date: "Sunday", children: "Channels" }),
    }));
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/<a(?=[^>]*aria-current="page")(?=[^>]*href="\/family\/settings\/integrations")/);
    for (const href of ["/family", "/family/schedule", "/family/whatsapp", "/family/settings", "/app/video-call"]) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html.match(/<header\b/g)).toHaveLength(1);
  });

  it("keeps all five elder destinations and greets only on home", async () => {
    const { ElderShell } = await import("@/components/elder/elder-shell");
    for (const path of ["/elder", "/elder/sos"]) {
      navigation.path = path;
      const html = renderToStaticMarkup(h(I18nProvider, {
        initialLocale: "hi", children: h(ElderShell, { date: "रविवार", children: "कसरत" }),
      }));
      expect(html.includes("नमस्ते, पापा जी")).toBe(path === "/elder");
      expect(html.match(/aria-current="page"/g)).toHaveLength(1);
      for (const href of ["/elder", "/elder/session", "/elder/history", "/elder/profile", "/elder/sos"]) {
        expect(html).toContain(`href="${href}"`);
      }
    }
  });

  it("renders useful content and final numbers before motion hydrates", async () => {
    const { PageTransition, StaggerList, StaggerItem, PressSpring, Reveal, CountUp } =
      await import("@/components/ui/motion-primitives");
    const html = renderToStaticMarkup(h(PageTransition, { children: [
      h(StaggerList, { key: "metrics", children: h(StaggerItem, { children: h(CountUp, { value: 92, suffix: "%" }) }) }),
      h(Reveal, { key: "cta", children: h(PressSpring, { children: "Save" }) }),
    ] }));
    expect(html).toContain("92%");
    expect(html).toContain('type="button"');
    expect(html).not.toContain("opacity:0");
  });

  it("shares one consistent morning without duplicate preview messages", async () => {
    const { familySeed } = await import("@/lib/family/view-model");
    const { elderSeed } = await import("@/lib/elder/view-model");
    expect(familySeed).toMatchObject({
      adherence: 92, streak: 18, exercises: { done: 4, total: 4 }, armRaises: { done: 24, goal: 20 },
      physio: { name: "Dr. Neha Mehta", progress: 62 },
    });
    expect(elderSeed.exercises).toEqual(familySeed.exercises);
    expect(elderSeed.painTrend).toHaveLength(7);
    expect(familySeed.whatsapp.length).toBeGreaterThan(1);
    expect(new Set(familySeed.whatsapp.map(m => m.text)).size).toBe(familySeed.whatsapp.length);
    expect(JSON.stringify(familySeed)).not.toMatch(/seene mein dard|taya ji|demo|sandbox|₹/i);
  });
});
