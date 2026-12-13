import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearExotelIvrSessionsForTests } from "@/lib/server/exotel-ivr";

describe("POST /api/webhooks/exotel", () => {
  beforeEach(() => {
    clearExotelIvrSessionsForTests();
    delete process.env.SAHARA_VOBIZ_FINALE_GO;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns ExoML with greeting clip on first hit", async () => {
    const { POST } = await import("@/app/api/webhooks/exotel/route");
    const res = await POST(
      new Request("http://127.0.0.1:44320/api/webhooks/exotel?elderId=e1&callSid=wh-1", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ CallSid: "wh-1", CustomField: JSON.stringify({ elderId: "e1" }) }).toString(),
      }),
    );
    expect(res.status).toBe(200);
    const xml = await res.text();
    expect(xml).toContain("<Response>");
    expect(xml).toContain("/clips/hi/keypad.yesno.mp3");
    expect(xml).toContain("<Gather");
  });

  it("skips when Vobiz finale GO", async () => {
    process.env.SAHARA_VOBIZ_FINALE_GO = "go";
    const { POST } = await import("@/app/api/webhooks/exotel/route");
    const res = await POST(
      new Request("http://127.0.0.1:44320/api/webhooks/exotel", { method: "POST", body: "" }),
    );
    expect(res.headers.get("x-sahara-exotel-ivr")).toBe("vobiz_finale_go");
    const xml = await res.text();
    expect(xml).toContain("fallback is off");
  });
});