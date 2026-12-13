import { demoNow } from "@/v3/core/demo-clock";

/** Current time; honours SAHARA_DEMO_CLOCK when set. */
export function now(): Date {
  return demoNow();
}