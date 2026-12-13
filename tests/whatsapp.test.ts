import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHmac, randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildSeedData } from "@/lib/server/seed";
import { readStore, updateStore } from "@/lib/server/store";
import { verifyMetaWebhookSignature } from "@/lib/server/whatsapp/client";
import { processMetaWebhookPayload } from "@/lib/server/whatsapp/webhook";
import { resetSaharaEnvCache } from "@/lib/env";

function signBody(body: string, secret: string): string {
  const hex = createHmac("sha256", secret).update(body, "utf8").digest("hex");
  return `sha256=${hex}`;
}

describe("Meta WhatsApp webhook", () => {
  const tmp = path.join(os.tmpdir(), `sahara-wa-${process.pid}`);
  const prevDir = process.env.DATA_DIR;
  const prevSecret = process.env.META_APP_SECRET;
  const prevVerify = process.env.META_VERIFY_TOKEN;

  beforeEach(() => {
    process.env.DATA_DIR = tmp;
    process.env.META_APP_SECRET = "test-meta-secret";
    process.env.META_VERIFY_TOKEN = "verify-me";
    resetSaharaEnvCache();
    fs.mkdirSync(tmp, { recursive: true });
    fs.writeFileSync(path.join(tmp, "sahara.json"), JSON.stringify(buildSeedData()));
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
  });

  afterEach(() => {
    if (prevDir === undefined) delete process.env.DATA_DIR;
    else process.env.DATA_DIR = prevDir;
    if (prevSecret === undefined) delete process.env.META_APP_SECRET;
    else process.env.META_APP_SECRET = prevSecret;
    if (prevVerify === undefined) delete process.env.META_VERIFY_TOKEN;
    else process.env.META_VERIFY_TOKEN = prevVerify;
    fs.rmSync(tmp, { recursive: true, force: true });
    delete (globalThis as { __saharaStore?: unknown }).__saharaStore;
    resetSaharaEnvCache();
  });

  it("rejects signature mismatch with 401", async () => {
    const { POST } = await import("@/app/api/webhooks/whatsapp/route");
    const body = JSON.stringify({ object: "whatsapp_business_account", entry: [] });
    const res = await POST(
      new Request("http://x/api/webhooks/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-hub-signature-256": "sha256=deadbeef" },
        body,
      }),
    );
    expect(res.status).toBe(401);
  });

  it("verifies hub.challenge on GET", async () => {
    const { GET } = await import("@/app/api/webhooks/whatsapp/route");
    const res = await GET(
      new Request(
        "http://x/api/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=12345",
      ),
    );
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("12345");
  });

  it("acks urgent alert from quick-reply webhook fixture", async () => {
    const data = readStore();
    const elder = data.elders[0]!;
    const sessionId = randomUUID();
    const alertId = randomUUID();
    const wamid = "wamid.HBgNOTE1OTg4MDAxMjM0NTY3FQIAERgSQjRCNDc4Q0JBM0Y5RTY5AA==";

    updateStore((d) => {
      d.alerts.push({
        id: alertId,
        elderId: elder.id,
        sessionId,
        severity: "urgent",
        reason: "seene mein dard",
        quote: "seene mein dard",
        createdAt: new Date().toISOString(),
        acknowledged: false,
      });
      d.messages.push({
        id: randomUUID(),
        elderId: elder.id,
        sessionId,
        to: elder.familyWhatsapp,
        toName: elder.familyName,
        body: "URGENT alert",
        kind: "alert",
        provider: "meta",
        status: "sent",
        providerMessageId: wamid,
        direction: "outbound",
        createdAt: new Date().toISOString(),
      });
    });

    const familyWa = elder.familyWhatsapp.replace(/\D/g, "");
    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: familyWa,
                    id: "wamid.inbound.ack.1",
                    type: "button",
                    button: { text: "Main call kar raha hoon" },
                    context: { id: wamid },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    const result = await processMetaWebhookPayload(payload);
    expect(result.ackedAlertId).toBe(alertId);
    const after = readStore();
    expect(after.alerts.find((a) => a.id === alertId)?.acknowledged).toBe(true);
    expect(after.messages.some((m) => m.direction === "inbound" && m.body.includes("call"))).toBe(true);
  });

  it("treats duplicate inbound message ids idempotently", async () => {
    const elder = readStore().elders[0]!;
    const payload = {
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    from: elder.familyWhatsapp.replace(/\D/g, ""),
                    id: "wamid.dupe.1",
                    type: "text",
                    text: { body: "hello" },
                  },
                ],
              },
            },
          ],
        },
      ],
    };
    const first = await processMetaWebhookPayload(payload);
    const inboundBefore = readStore().messages.filter((m) => m.direction === "inbound").length;
    const second = await processMetaWebhookPayload(payload);
    const inboundAfter = readStore().messages.filter((m) => m.direction === "inbound").length;
    expect(first.processed).toBe(1);
    expect(second.duplicates).toBe(1);
    expect(inboundAfter).toBe(inboundBefore);
  });

  it("maps delivered status webhooks to message deliveryStage", async () => {
    const elder = readStore().elders[0]!;
    const wamid = "wamid.status.delivered.1";
    updateStore((d) => {
      d.messages.push({
        id: randomUUID(),
        elderId: elder.id,
        sessionId: null,
        to: elder.familyWhatsapp,
        toName: elder.familyName,
        body: "Summary",
        kind: "summary",
        provider: "meta",
        status: "sent",
        providerMessageId: wamid,
        direction: "outbound",
        createdAt: new Date().toISOString(),
      });
    });

    await processMetaWebhookPayload({
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [{ id: wamid, status: "delivered", recipient_id: "9198000123456" }],
              },
            },
          ],
        },
      ],
    });

    const msg = readStore().messages.find((m) => m.providerMessageId === wamid);
    expect(msg?.deliveryStage).toBe("delivered");
  });

  it("computes valid HMAC signatures", () => {
    const body = '{"hello":"world"}';
    const sig = signBody(body, "secret");
    expect(verifyMetaWebhookSignature(body, sig, "secret")).toBe(true);
    expect(verifyMetaWebhookSignature(body, sig, "wrong")).toBe(false);
  });
});

describe("sendWhatsApp fallback", () => {
  it("writes failed send to inbox path (status failed)", async () => {
    const { sendWhatsApp } = await import("@/lib/server/providers");
    process.env.SAHARA_MODE = "live";
    resetSaharaEnvCache();
    const res = await sendWhatsApp("+919900000000", "test body", { kind: "summary" });
    expect(res.status).toBe("failed");
    expect(res.error).toMatch(/SAHARA_ALLOWED_PHONES/i);
    process.env.SAHARA_MODE = "demo";
    resetSaharaEnvCache();
  });
});