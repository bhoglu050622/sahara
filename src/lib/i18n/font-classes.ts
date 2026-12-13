import { uiScriptFamily, type UiLocale } from "./types";

/** Client-safe font class names (pairs with CSS variables loaded in root layout). */
export function activeFontFamilyClass(locale: UiLocale): string {
  const family = uiScriptFamily(locale);
  switch (family) {
    case "latin":
      return "font-sans";
    case "devanagari":
      return "font-devanagari";
    case "gurmukhi":
      return "font-gurmukhi";
    case "bengali":
      return "font-bengali";
    case "tamil":
      return "font-tamil";
    case "telugu":
      return "font-telugu";
    case "gujarati":
      return "font-gujarati";
    case "kannada":
      return "font-kannada";
    case "malayalam":
      return "font-malayalam";
    case "oriya":
      return "font-oriya";
    case "arabic":
      return "font-urdu";
    default:
      return "font-sans";
  }
}