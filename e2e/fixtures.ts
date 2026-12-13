/* eslint-disable react-hooks/rules-of-hooks -- Playwright fixture `use` callback, not React */
import { test as base } from "@playwright/test";

export * from "@playwright/test";

/**
 * Silent browser for every e2e test: speechSynthesis is replaced by a recorder
 * (window.__spoken keeps the requested lines so tests can still assert speech was
 * requested), and media elements start muted. Chromium also runs with --mute-audio
 * (playwright.config.ts), so nothing reaches the machine's speakers.
 */
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      const w = window as unknown as { __spoken: string[] };
      w.__spoken = [];
      const synth = window.speechSynthesis;
      if (synth) {
        const fakeSpeak = (u: SpeechSynthesisUtterance) => {
          w.__spoken.push(u.text);
          setTimeout(() => {
            u.onstart?.(new Event("start") as SpeechSynthesisEvent);
            u.onend?.(new Event("end") as SpeechSynthesisEvent);
          }, 10);
        };
        try {
          Object.defineProperty(synth, "speak", { value: fakeSpeak, configurable: true });
          Object.defineProperty(synth, "cancel", { value: () => {}, configurable: true });
          Object.defineProperty(synth, "pause", { value: () => {}, configurable: true });
          Object.defineProperty(synth, "resume", { value: () => {}, configurable: true });
        } catch {
          /* ignore */
        }
      }
      const origPlay = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
        this.muted = true;
        return origPlay.call(this);
      };
    });
    await use(context);
  },
});
