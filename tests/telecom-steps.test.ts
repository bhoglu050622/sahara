import { describe, expect, it } from "vitest";
import { telecomSteps } from "@/lib/conversation/telecom-steps";

const states = (steps: ReturnType<typeof telecomSteps>) => Object.fromEntries(steps.map((s) => [s.id, s.state]));

describe("telecom status steps", () => {
  it("happy path skips SAFETY HALT instead of lighting it", () => {
    const s = states(telecomSteps("hangup", { dispatching: true }));
    expect(s.safety_halt).toBe("skipped");
    expect(s.gather).toBe("done");
    expect(s.wa_dispatch).toBe("active");
  });

  it("red flag shows SAFETY HALT as halt, and keeps it after hangup", () => {
    expect(states(telecomSteps("safety_halt")).safety_halt).toBe("halt");
    const after = states(telecomSteps("hangup", { halted: true, dispatching: true }));
    expect(after.safety_halt).toBe("halt");
    expect(after.hangup).toBe("done");
  });

  it("hides WA DISPATCH until dispatching", () => {
    expect(telecomSteps("gather").map((s) => s.id)).not.toContain("wa_dispatch");
    expect(states(telecomSteps("gather")).safety_halt).toBe("pending");
  });
});
