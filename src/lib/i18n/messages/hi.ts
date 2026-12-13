import type { MessageKey } from "./en";
import catalog from "./hi.json";

export const hi: Record<MessageKey, string> = catalog as Record<MessageKey, string>;