import type { UiLocale } from "./types";
import type { MessageKey } from "./messages/en";
import hi from "./messages/hi.json";
import hiLatn from "./messages/hi-Latn.json";
import enIN from "./messages/en-IN.json";
import pa from "./messages/pa.json";
import bn from "./messages/bn.json";
import mr from "./messages/mr.json";
import te from "./messages/te.json";
import ta from "./messages/ta.json";
import gu from "./messages/gu.json";
import kn from "./messages/kn.json";
import ml from "./messages/ml.json";
import or from "./messages/or.json";
import as from "./messages/as.json";
import ur from "./messages/ur.json";

export const MESSAGE_CATALOGS: Record<UiLocale, Record<string, string>> = {
  hi,
  "hi-Latn": hiLatn,
  "en-IN": enIN,
  pa,
  bn,
  mr,
  te,
  ta,
  gu,
  kn,
  ml,
  or,
  as,
  ur,
};

export function catalogKeys(locale: UiLocale): string[] {
  return Object.keys(MESSAGE_CATALOGS[locale]).sort();
}

export function messageFromCatalog(locale: UiLocale, key: MessageKey): string | undefined {
  return MESSAGE_CATALOGS[locale][key];
}