import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dictateFromAudio } from "@/v3/insights/dictate";

describe("dictate API", () => {
  beforeEach(() => {
    delete process.env.WISPR_API_KEY;
  });

  afterEach(() => {
    delete process.env.WISPR_API_KEY;
    vi.restoreAllMocks();
  });

  it("returns stub without key", async () => {
    const res = await dictateFromAudio("base64audio", "en", "ask");
    expect(res.mode).toBe("stub");
    expect(res.text).toBe("");
  });

  it("uses mocked fetch when key present", async () => {
    process.env.WISPR_API_KEY = "test-key";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ text: "Is his knee better?" }),
    });
    const res = await dictateFromAudio("abcd", "en", "ask", fetchMock as unknown as typeof fetch);
    expect(res.mode).toBe("wispr");
    expect(res.text).toBe("Is his knee better?");
    expect(fetchMock).toHaveBeenCalledOnce();
    const payload = JSON.stringify(res);
    expect(payload).not.toContain("test-key");
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toContain("Bearer");
    expect(headers.Authorization).toContain("test-key");
    expect(payload).not.toContain("Bearer");
    expect(payload).not.toContain("test-key");
  });
});