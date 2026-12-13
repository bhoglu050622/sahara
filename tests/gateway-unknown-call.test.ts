import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startMockUpstash } from "./helpers/mock-upstash";
import { clearStoreSlotsForTests, readStore } from "@/lib/server/store";

let mock: Awaited<ReturnType<typeof startMockUpstash>>;
function instance() {
  process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "sahara-gw-"));
  clearStoreSlotsForTests();
}
const TOKEN = "test-admin";
const post = (body: object) => new Request("http://x/", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json", "x-sahara-admin-token": TOKEN } });

describe("gateway flow across serverless instances (422 unknown call regression)", () => {
  beforeAll(async () => {
    mock = await startMockUpstash();
    process.env.KV_REST_API_URL = mock.url;
    process.env.KV_REST_API_TOKEN = "t";
    process.env.SAHARA_ADMIN_TOKEN = TOKEN;
  });
  afterAll(async () => {
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
    await mock.close();
    clearStoreSlotsForTests();
  });

  it("start with a never-registered callId bootstraps, and input on another instance works", async () => {
    const { POST: start } = await import("@/app/api/v3/telephony/gateway/start/route");
    const { POST: input } = await import("@/app/api/v3/telephony/gateway/[callId]/input/route");
    instance();
    // seed via a first request
    const elderId = readStore().elders[0].id;
    const callId = "vobiz-call-" + Date.now();
    const r1 = await start(post({ elderId, carrier: "vobiz_stream", callId }));
    const j1 = (await r1.json()) as { callId: string; output: { say: { promptId: string }[] } };
    expect(r1.status).toBe(200);
    expect(j1.callId).toBe(callId);
    expect(j1.output.say.map((s) => s.promptId)).toContain("v3.greet");
    instance(); // a different lambda: fresh memory + /tmp, same Redis
    const r2 = await input(post({ carrier: "vobiz_stream", input: { type: "dtmf", digit: "1" } }), { params: Promise.resolve({ callId }) });
    expect(r2.status).toBe(200);
    instance();
    const other = "lost-" + Date.now();
    const r3 = await input(post({ carrier: "vobiz_stream", elderId, input: { type: "dtmf", digit: "1" } }), { params: Promise.resolve({ callId: other }) });
    expect(r3.status).toBe(200);
  });
});
