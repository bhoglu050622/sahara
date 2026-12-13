import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { replaceStore, readStore } from "@/lib/server/store";
import { resetSaharaEnvCache } from "@/lib/env";
import { applyV3Seed } from "@/v3/core/seed-v3";
import {
  buildWaMeUrl,
  deliverMessage,
  queueFamilyMessage,
  sendMetaFreeformOrTemplate,
} from "@/v3/messaging/delivery";
import type { V3WhatsAppMessage } from "@/v3/messaging/message-record";

const tmp = path.join(os.tmpdir(), `sahara-d-del-${process.pid}`);

describe("WhatsApp delivery", () => {
  beforeEach(() => {
    process.env.DATA_DIR = tmp;
    process.env.SAHARA_MODE = "demo";
    resetSaharaEnvCache();
    fs.mkdirSync(tmp, { recursive: true });
    replaceStore(applyV3Seed(buildSeedData()));
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
    delete process.env.SAHARA_MODE;
    delete process.env.META_WHATSAPP_TOKEN;
    delete process.env.META_WHATSAPP_PHONE_NUMBER_ID;
    delete process.env.SAHARA_ALLOWED_PHONES;
    resetSaharaEnvCache();
  });

  it("builds wa.me link for Rohit demo number", () => {
    const url = buildWaMeUrl("+919800011002", "Hello Rohit");
    expect(url).toBe("https://wa.me/919800011002?text=Hello%20Rohit");
  });

  it("does not send meta to non-allow-listed number in live mode", async () => {
    process.env.SAHARA_MODE = "live";
    process.env.META_WHATSAPP_TOKEN = "tok";
    process.env.META_WHATSAPP_PHONE_NUMBER_ID = "123";
    process.env.SAHARA_ALLOWED_PHONES = "+919800011002";
    resetSaharaEnvCache();
    const fetchMock = vi.fn();
    const id = queueFamilyMessage({
      elderId: "demo-elder-papa-ji",
      callId: "c1",
      to: "+919900000000",
      toName: "Stranger",
      waKind: "stop",
      lang: "en",
    });
    await deliverMessage(id, "c1");
    expect(fetchMock).not.toHaveBeenCalled();
    const msg = readStore().messages.find((m) => m.id === id);
    expect(msg?.status).toBe("failed");
  });

  it("Meta 131047 falls back to hello_world and needs wa link", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        text: async () => '{"error":{"code":131047}}',
      })
      .mockResolvedValueOnce({
        ok: true,
        text: async () => '{"messages":[{"id":"wamid.tpl"}]}',
      });
    const msg: V3WhatsAppMessage = {
      id: "m1",
      elderId: "e",
      sessionId: null,
      to: "+919800011002",
      toName: "Rohit",
      body: "Test",
      kind: "summary",
      provider: "meta",
      status: "sent",
      createdAt: new Date().toISOString(),
    };
    const res = await sendMetaFreeformOrTemplate(msg, fetchMock as unknown as typeof fetch);
    expect(res.ok).toBe(true);
    expect(res.needsWaLink).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});