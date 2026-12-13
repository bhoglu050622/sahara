import { describe, expect, it } from "vitest";
import { gatewayPlayAudioUrl } from "@/lib/voice/gateway-play-url";

describe("gatewayPlayAudioUrl", () => {
  it("maps promptId to public clip", () => {
    expect(gatewayPlayAudioUrl("hi", { promptId: "greeting.open", text: "x" })).toBe(
      "/clips/hi/greeting.open.mp3",
    );
  });
  it("uses tts for dynamic lines without promptId", () => {
    const url = gatewayPlayAudioUrl("pa", { text: "dynamic line" });
    expect(url).toMatch(/^\/api\/tts\?/);
    expect(url).toContain("locale=pa");
  });
});