import type { Page } from "@playwright/test";

const DEMO_ELDER = "+917892578216";
const DEMO_FAMILY = "+919800011002";
const DEMO_OTP = "123456";

/** Inject a deterministic SpeechRecognition stub for local L2 calls. */
export async function installSpeechStub(page: Page) {
  await page.addInitScript(() => {
    class FakeSpeechRecognition {
      static queue: string[] = [];
      lang = "hi-IN";
      continuous = false;
      interimResults = true;
      onresult: ((ev: { resultIndex: number; results: { isFinal: boolean; 0: { transcript: string } }[] }) => void) | null =
        null;
      onend: (() => void) | null = null;
      onerror: ((ev: { error: string }) => void) | null = null;
      start() {
        const text = (window as unknown as { __saharaUtterance?: string }).__saharaUtterance;
        if (text) {
          const res = [{ isFinal: true, 0: { transcript: text } }] as {
            isFinal: boolean;
            0: { transcript: string };
          }[];
          this.onresult?.({ resultIndex: 0, results: res });
        }
        this.onend?.();
      }
      stop() {
        this.onend?.();
      }
      abort() {
        this.onend?.();
      }
    }
    (window as unknown as { webkitSpeechRecognition: typeof FakeSpeechRecognition }).webkitSpeechRecognition =
      FakeSpeechRecognition;
    (window as unknown as { SpeechRecognition: typeof FakeSpeechRecognition }).SpeechRecognition =
      FakeSpeechRecognition;
  });
}

export async function demoLogin(page: Page, role: "elder" | "family") {
  await page.goto("/");
  await page.evaluate(async (r) => {
    await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: r }),
    });
  }, role);
}

export async function fetchDemoOtp(page: Page, phoneDigits: string): Promise<string> {
  const res = await page.request.post("/api/auth/otp/send", { data: { phone: phoneDigits } });
  const body = (await res.json()) as { demoCode?: string };
  if (!body.demoCode) throw new Error("demoCode missing from OTP send in demo mode");
  return body.demoCode;
}

export { DEMO_ELDER, DEMO_FAMILY, DEMO_OTP };