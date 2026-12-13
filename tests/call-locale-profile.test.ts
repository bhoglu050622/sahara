import { describe, expect, it } from "vitest";
import { LOCALES } from "@/lib/content/locales";
import { callLocaleOptions } from "@/lib/content/call-locales";
import { uiStatusTagKey } from "@/lib/i18n";

describe("profile call locale list", () => {
  it("lists every registry locale with native name and Live/Beta tag parity", () => {
    const opts = callLocaleOptions({ simulator: true });
    expect(opts).toHaveLength(LOCALES.length);
    for (const id of LOCALES) {
      const opt = opts.find((o) => o.id === id);
      expect(opt?.native, id).toBeTruthy();
      const tag = uiStatusTagKey(id);
      if (id === "hi" || id === "pa" || id === "en-IN") {
        expect(tag).toBe("lang.status.live");
      } else {
        expect(tag).toBe("lang.status.beta");
      }
    }
  });
});