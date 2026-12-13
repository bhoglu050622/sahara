import { describe, expect, it } from "vitest";
import { GatewayPlaybackQueue } from "@/lib/client/gateway-playback";
import type { SaharaVoice } from "@/lib/client/voice";

function fakeVoice() {
  const played: string[] = [];
  let release: (() => void) | null = null;
  const voice = {
    onPlaybackStart: null as null | (() => void),
    playUrl: (url: string) =>
      new Promise<void>((resolve) => {
        played.push(url);
        release = resolve;
      }),
    cancel: () => release?.(),
  };
  return { voice: voice as unknown as SaharaVoice, played, finish: () => release?.() };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

describe("GatewayPlaybackQueue", () => {
  it("plays every queued line in order (live run dropped the disclosure line)", async () => {
    const v = fakeVoice();
    const q = new GatewayPlaybackQueue(v.voice, () => "hi");
    q.enqueue({ promptId: "greeting.open", text: "a" });
    q.enqueue({ promptId: "disclosure.short", text: "b" });
    q.enqueue({ promptId: "question.consent", text: "c" });
    for (let i = 0; i < 3; i++) {
      await tick();
      v.finish();
    }
    await tick();
    expect(v.played.map((u) => u.split("/").pop())).toEqual([
      "greeting.open.mp3",
      "disclosure.short.mp3",
      "question.consent.mp3",
    ]);
  });

  it("drops everything queued before a halt, but plays lines queued after it", async () => {
    const v = fakeVoice();
    const q = new GatewayPlaybackQueue(v.voice, () => "hi");
    q.enqueue({ promptId: "greeting.open", text: "a" });
    q.enqueue({ promptId: "disclosure.short", text: "b" });
    await tick();
    q.halt(() => 0, 0);
    q.enqueue({ promptId: "gentle.user_stop", text: "c" });
    for (let i = 0; i < 3; i++) {
      await tick();
      v.finish();
    }
    await tick();
    expect(v.played.map((u) => u.split("/").pop())).toEqual(["greeting.open.mp3", "gentle.user_stop.mp3"]);
  });
});
