import { describe, expect, it } from "vitest";
import { eventTabs, prettyXml } from "@/lib/event-tabs";
import { buildOpenAIPolishPayload, telephonyWireVariants, whatsappWireVariants } from "@/lib/server/provider-payloads";
import { buildSeedData } from "@/lib/server/seed";
import type { ProviderEvent, ProviderEventKind, WireRequest, WireVariant } from "@/lib/types";

function event(kind: ProviderEventKind, provider: string, request: WireRequest, variants?: WireVariant[]): ProviderEvent {
  return { id: kind, kind, label: kind, provider, mode: "mock", sessionId: null, createdAt: new Date().toISOString(), request, variants };
}

describe("event log tabs", () => {
  const elder = buildSeedData().elders[0];

  it("telephony: Twilio primary tab plus Exotel and Vobiz wire variants", () => {
    const variants = telephonyWireVariants(elder);
    const tabs = eventTabs(event("telephony", "twilio", variants[0]!.request, variants));
    expect(tabs.map((t) => t.label)).toEqual(["Twilio", "Exotel", "Vobiz"]);
    expect(tabs[0]!.primary).toBe(true);
    expect(tabs.filter((t) => t.primary)).toHaveLength(1);
  });

  it("WhatsApp: the Meta request is primary and labeled Meta, not Twilio", () => {
    const variants = whatsappWireVariants("+919419122834", "hello");
    const meta = variants.find((v) => v.provider === "meta")!;
    const tabs = eventTabs(event("whatsapp", "mock", meta.request, variants));
    expect(tabs[0]!.label).toBe("Meta Cloud API");
    expect(tabs[0]!.primary).toBe(true);
    expect(tabs.map((t) => t.label)).toEqual(["Meta Cloud API", "Twilio"]);
  });

  it("LLM event without variants gets a single OpenAI tab", () => {
    const tabs = eventTabs(event("llm", "openai", buildOpenAIPolishPayload("template")));
    expect(tabs).toHaveLength(1);
    expect(tabs[0]!.label).toBe("OpenAI");
    expect(tabs[0]!.primary).toBe(true);
  });

  it("prettyXml indents nested TwiML", () => {
    const out = prettyXml('<Response><Say language="hi-IN">Namaste</Say><Gather input="speech dtmf"><Say>1</Say></Gather><Hangup/></Response>');
    expect(out.split("\n")).toEqual([
      "<Response>",
      '  <Say language="hi-IN">Namaste</Say>',
      '  <Gather input="speech dtmf">',
      "    <Say>1</Say>",
      "  </Gather>",
      "  <Hangup/>",
      "</Response>",
    ]);
  });
});
