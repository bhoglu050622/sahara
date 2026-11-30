import { describe, expect, it } from "vitest";
import {
  buildMetaWhatsAppPayload,
  buildOpenAIPolishPayload,
  buildTwilioCallPayload,
  exotelExomlReference,
  mockSyntheticResponse,
  twilioGreetingTwiml,
} from "@/lib/server/provider-payloads";
import { buildSeedData } from "@/lib/server/seed";

describe("provider payload builders", () => {
  const elder = buildSeedData().elders[0];

  it("embeds Hindi Say and Gather in Twilio TwiML", () => {
    const twiml = twilioGreetingTwiml(elder, true);
    expect(twiml).toContain("<Gather");
    expect(twiml).toContain('language="hi-IN"');
    expect(twiml).toContain("नमस्ते");
  });

  it("builds Twilio call form with Twiml field", () => {
    const wire = buildTwilioCallPayload(elder);
    expect(wire.method).toBe("POST");
    expect(wire.url).toContain("/Calls.json");
    expect(wire.format).toBe("form");
    const body = wire.body as Record<string, string>;
    expect(body.Twiml).toContain("<Response>");
  });

  it("builds Meta WhatsApp Cloud API JSON", () => {
    const wire = buildMetaWhatsAppPayload(elder.familyWhatsapp, "Test body");
    expect(wire.format).toBe("json");
    expect(wire.url).toContain("graph.facebook.com");
    const body = wire.body as Record<string, unknown>;
    expect(body.messaging_product).toBe("whatsapp");
    expect((body.text as { body: string }).body).toBe("Test body");
  });

  it("builds OpenAI polish JSON with system prompt", () => {
    const wire = buildOpenAIPolishPayload("Papa ne session kiya.");
    expect((wire.body as { model: string }).model).toBe("gpt-4o-mini");
    const messages = (wire.body as { messages: { role: string }[] }).messages;
    expect(messages[0]?.role).toBe("system");
    expect(messages[1]?.role).toBe("user");
  });

  it("includes ExoML reference with Gather", () => {
    const xml = exotelExomlReference(elder);
    expect(xml).toContain("<Gather");
    expect(xml).toContain("hi-IN");
  });

  it("returns synthetic provider SIDs", () => {
    expect(mockSyntheticResponse("twilio").status).toBe(201);
    expect(mockSyntheticResponse("meta").body).toHaveProperty("messages");
    expect(mockSyntheticResponse("twilio", { to: "+919835041267", from: "+15550001111" }).body).toMatchObject({ to: "+919835041267", from: "+15550001111" });
    expect(mockSyntheticResponse("meta", { to: "+91 94191 22834" }).body.contacts).toEqual([{ input: "919419122834", wa_id: "919419122834" }]);
  });
});