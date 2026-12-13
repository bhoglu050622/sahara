import type { Locale } from "@/lib/content/locales";
import { getSpendMeter } from "../spend-guard.js";
import { AzureStt } from "./azure.js";
import { KeypadOnlyStt } from "./keypad-only.js";
import { SarvamStt } from "./sarvam.js";
import { StubStt } from "./stub.js";
import type { SttAdapter, SttScriptLine } from "./types.js";

export type ResolveSttOpts = {
  locale: Locale;
  /** Call-sim persona script — always wins when provided. */
  script?: SttScriptLine[];
  sarvamApiKey?: string;
  azureApiKey?: string;
};

export function resolveSttAdapter(opts: ResolveSttOpts): SttAdapter {
  if (opts.script && opts.script.length > 0) {
    return new StubStt(opts.script);
  }

  const tier = getSpendMeter().snapshot().tier;
  if (tier === "keypad_only") {
    return new KeypadOnlyStt();
  }

  const sarvamKey = opts.sarvamApiKey ?? process.env.SARVAM_API_KEY ?? "";
  const azureKey = opts.azureApiKey ?? process.env.AZURE_SPEECH_KEY ?? "";

  if (tier === "azure") {
    if (azureKey) return new AzureStt(opts.locale);
    return new StubStt([]);
  }

  if (sarvamKey) return new SarvamStt(opts.locale, { apiKey: sarvamKey });
  if (azureKey) return new AzureStt(opts.locale);
  return new StubStt([]);
}