import "server-only";
import type { ProviderId, ProviderPublicStatus } from "@/v4/contracts";
import { PROVIDER_IDS } from "@/v4/contracts";
import { vaultPublicMeta } from "./vault";
import { readSettings } from "./settings";
import { getProviderConfig } from "@/v4/runtime/providers";

const maskTail = (v: string, keep = 4) => (v.length > keep ? "\u2022\u2022\u2022\u2022" + v.slice(-keep) : "\u2022\u2022\u2022\u2022");

/** Non-secret WhatsApp fields for /admin. The Twilio auth token and Meta token are never included. */
async function whatsappPublicFields(): Promise<Record<string, string>> {
  const cfg = await getProviderConfig("whatsapp");
  if (!cfg) return {};
  if (cfg.providerMode !== "meta" && cfg.accountSid && cfg.authToken) {
    return {
      provider: "twilio",
      accountSid: cfg.accountSid.slice(0, 2) + maskTail(cfg.accountSid),
      authToken: maskTail(cfg.authToken),
      fromNumber: cfg.fromNumber ?? "",
      defaultRecipient: cfg.defaultRecipient ?? "",
    };
  }
  return { provider: "meta", phoneNumberId: cfg.phoneNumberId ?? "", token: cfg.token ? maskTail(cfg.token) : "" };
}

export async function listProviderPublicStatus(): Promise<ProviderPublicStatus[]> {
  const settings = readSettings();
  const out: ProviderPublicStatus[] = [];
  for (const id of PROVIDER_IDS) {
    const meta = vaultPublicMeta(id);
    let configured = meta.configured;
    let last4 = meta.last4;
    let updatedAt = meta.updatedAt;
    if (!configured) {
      const cfg = await getProviderConfig(id);
      if (cfg) {
        configured = true;
        const firstSecret = Object.values(cfg as Record<string, string>).find((v) => typeof v === "string" && v.length >= 4);
        last4 = firstSecret ? firstSecret.slice(-4) : "env";
        updatedAt = null;
      }
    }
    out.push({
      id,
      configured,
      last4,
      mode: settings.providerModes[id],
      updatedAt,
      ...(id === "whatsapp" && configured ? { publicFields: await whatsappPublicFields() } : {}),
    });
  }
  return out;
}