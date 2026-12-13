import "server-only";
import { vaultPublicMeta } from "./vault";
import { readSettings } from "./settings";
import { TWILIO_SANDBOX_FROM } from "@/lib/server/whatsapp/twilio";

const env = (name: string) => (process.env[name] ?? "").trim();

function hasAll(names: string[]): boolean {
  return names.every((n) => env(n).length > 0);
}

export type VoiceFallbackStatus = {
  checkedAt: string;
  sarvam: { configured: boolean; source: "vault" | "env" | "none" };
  azureSpeech: { configured: boolean };
  twilioVoiceFallback: { configured: boolean };
  twilioWhatsAppSandbox: { configured: boolean; fromHint: string };
  telephony: {
    provider: "vobiz" | "twilio" | "exotel" | "exotel_ivr" | "mock";
    configured: boolean;
  };
  whatsapp: {
    effectiveMode: "demo" | "live";
    provider: "twilio" | "meta" | "mock";
    killSwitch: boolean;
  };
};

/** Read-only integration flags for /admin — never exposes secrets. */
export async function buildVoiceFallbackStatus(): Promise<VoiceFallbackStatus> {
  const { telephonyProvider, whatsappProvider } = await import("@/lib/server/providers");
  const settings = readSettings();
  const sarvamVault = vaultPublicMeta("sarvam").configured;
  const sarvamEnv = Boolean(env("SARVAM_API_KEY"));
  const telephony = telephonyProvider();
  const waProvider = whatsappProvider();
  const envLive = env("SAHARA_MODE") === "live";
  const waEffectiveLive =
    envLive &&
    settings.mode === "live" &&
    !settings.killSwitches.whatsapp &&
    settings.providerModes.whatsapp === "live";

  return {
    checkedAt: new Date().toISOString(),
    sarvam: {
      configured: sarvamVault || sarvamEnv,
      source: sarvamVault ? "vault" : sarvamEnv ? "env" : "none",
    },
    azureSpeech: {
      configured: hasAll(["AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION"]),
    },
    twilioVoiceFallback: {
      configured: hasAll(["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_CALL_FROM"]),
    },
    twilioWhatsAppSandbox: {
      configured: hasAll(["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_WHATSAPP_FROM"]),
      fromHint: TWILIO_SANDBOX_FROM,
    },
    telephony: {
      provider: telephony,
      configured: telephony !== "mock",
    },
    whatsapp: {
      effectiveMode: waEffectiveLive ? "live" : "demo",
      provider: waProvider,
      killSwitch: Boolean(settings.killSwitches.whatsapp),
    },
  };
}