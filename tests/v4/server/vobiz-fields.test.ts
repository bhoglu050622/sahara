import { describe, expect, it } from "vitest";
import { parseProviderFields } from "@/v4/server/schemas";

describe("vobiz vault fields", () => {
  it("accepts Auth ID + Auth Token + caller number", () => {
    const f = parseProviderFields("vobiz", { authId: "MA_ABCD1234", authToken: "x".repeat(64), fromNumber: "+918000000000" });
    expect(f).toMatchObject({ authId: "MA_ABCD1234", fromNumber: "+918000000000" });
  });
  it("rejects the old single apiKey shape", () => {
    expect(() => parseProviderFields("vobiz", { apiKey: "abcdefghij" })).toThrow();
  });
  it("rejects a non-E.164 caller number", () => {
    expect(() => parseProviderFields("vobiz", { authId: "MA_ABCD1234", authToken: "x".repeat(64), fromNumber: "08064264631" })).toThrow();
  });
});

