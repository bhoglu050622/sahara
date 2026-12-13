// OWNER: Track A. SERVER ONLY. Signatures are a contract; Track A replaces internals with the AES-256-GCM vault.
import "server-only";
import type { ProviderConfigMap, ProviderId } from "@/v4/contracts";
import { decryptProviderConfig, vaultPublicMeta } from "@/v4/server/vault";
import { readSettings, reserveSpendUnits } from "@/v4/server/settings";

/** Returns decrypted provider config or null when not configured. Never send the result to a client. */
export async function getProviderConfig<P extends ProviderId>(id: P): Promise<ProviderConfigMap[P] | null> {
  const fromVault = decryptProviderConfig(id);
  if (fromVault) return fromVault;

  if (id === "muse") {
    const apiKey = process.env.MUSE_API_KEY?.trim();
    const agentId = process.env.MUSE_AGENT_ID?.trim();
    const endpoint = process.env.MUSE_ENDPOINT?.trim();
    return apiKey && agentId && endpoint ? ({ apiKey, agentId, endpoint } as ProviderConfigMap[P]) : null;
  }
  if (id === "sarvam") {
    const apiKey = process.env.SARVAM_API_KEY?.trim();
    return apiKey ? ({ apiKey } as ProviderConfigMap[P]) : null;
  }
  if (id === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    return apiKey ? ({ apiKey } as ProviderConfigMap[P]) : null;
  }
  if (id === "wispr") {
    const apiKey = process.env.WISPR_API_KEY?.trim();
    return apiKey ? ({ apiKey } as ProviderConfigMap[P]) : null;
  }
  if (id === "whatsapp") {
    const accountSid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const authToken = process.env.TWILIO_AUTH_TOKEN?.trim();
    const fromNumber = process.env.TWILIO_WHATSAPP_FROM?.trim();
    const defaultRecipient = process.env.TWILIO_WHATSAPP_DEFAULT_TO?.trim() || undefined;
    return accountSid && authToken && fromNumber
      ? ({ providerMode: "twilio", accountSid, authToken, fromNumber, defaultRecipient } as ProviderConfigMap[P])
      : null;
  }
  return null;
}

/** Reserve spend before a billable action. Returns false when a cap or kill switch blocks it. */
export async function reserveSpend(id: ProviderId, units: number): Promise<boolean> {
  const settings = readSettings();
  if (settings.killSwitches.calls && (id === "exotel" || id === "vobiz")) return false;
  if (settings.killSwitches.tts && id === "sarvam") return false;
  if (settings.killSwitches.video && id === "muse") return false;
  if (settings.killSwitches.whatsapp && id === "whatsapp") return false;
  return reserveSpendUnits(id, units);
}