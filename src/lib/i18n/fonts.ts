import {
  Atkinson_Hyperlegible_Mono,
  Atkinson_Hyperlegible_Next,
  Eczar,
  Inter,
  JetBrains_Mono,
  Mukta,
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Noto_Sans_Gujarati,
  Noto_Sans_Kannada,
  Noto_Sans_Malayalam,
  Noto_Sans_Oriya,
  Noto_Sans_Tamil,
  Noto_Sans_Telugu,
  Noto_Sans_Gurmukhi,
  Noto_Nastaliq_Urdu,
  Playfair_Display,
  Poppins,
  Spline_Sans_Mono,
} from "next/font/google";
import { uiScriptFamily, type UiLocale } from "./types";

export { activeFontFamilyClass } from "./font-classes";

const eczar = Eczar({
  subsets: ["devanagari", "latin"],
  weight: ["500", "600", "700"],
  variable: "--font-eczar",
  display: "swap",
});

const atkinson = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-atkinson",
  display: "swap",
});

const atkinsonMono = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"],
  weight: ["400", "600"],
  variable: "--font-atkinson-mono",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-jetbrains",
  display: "swap",
});

const mukta = Mukta({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mukta",
  display: "swap",
});

const notoGurmukhi = Noto_Sans_Gurmukhi({
  subsets: ["gurmukhi"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-gurmukhi",
  display: "swap",
  preload: false,
});

const notoBengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-bengali",
  display: "swap",
  preload: false,
});

// Tamil glyphs read heavy at 700 — cap at 600 so mixed-script lines stay balanced.
const notoTamil = Noto_Sans_Tamil({
  subsets: ["tamil"],
  weight: ["400", "500", "600"],
  variable: "--font-noto-tamil",
  display: "swap",
  preload: false,
});

const notoTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-telugu",
  display: "swap",
  preload: false,
});

const notoGujarati = Noto_Sans_Gujarati({
  subsets: ["gujarati"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-gujarati",
  display: "swap",
  preload: false,
});

const notoKannada = Noto_Sans_Kannada({
  subsets: ["kannada"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-kannada",
  display: "swap",
  preload: false,
});

const notoMalayalam = Noto_Sans_Malayalam({
  subsets: ["malayalam"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-malayalam",
  display: "swap",
  preload: false,
});

const notoOriya = Noto_Sans_Oriya({
  subsets: ["oriya"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-oriya",
  display: "swap",
  preload: false,
});

const notoUrdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-urdu",
  display: "swap",
  preload: false,
});

/* ── Stitch warm-editorial faces (exposed as --st-font-* in globals.css) ── */

const playfair = Playfair_Display({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-playfair",
  display: "swap",
});

const poppins = Poppins({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

const splineMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-spline-mono",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-devanagari",
  display: "swap",
  preload: false,
});

const SCRIPT_FONT_CLASS: Record<ReturnType<typeof uiScriptFamily>, string> = {
  latin: inter.variable,
  devanagari: mukta.variable,
  gurmukhi: notoGurmukhi.variable,
  bengali: notoBengali.variable,
  tamil: notoTamil.variable,
  telugu: notoTelugu.variable,
  gujarati: notoGujarati.variable,
  kannada: notoKannada.variable,
  malayalam: notoMalayalam.variable,
  oriya: notoOriya.variable,
  arabic: notoUrdu.variable,
};

/** CSS variables for all faces; active script variable listed first for preload hints. */
export function fontVariablesForUiLocale(locale: UiLocale): string {
  const family = uiScriptFamily(locale);
  const active = SCRIPT_FONT_CLASS[family];
  const all = new Set([
    active,
    eczar.variable,
    atkinson.variable,
    atkinsonMono.variable,
    inter.variable,
    jetbrains.variable,
    mukta.variable,
    playfair.variable,
    poppins.variable,
    splineMono.variable,
    notoDevanagari.variable,
  ]);
  for (const v of Object.values(SCRIPT_FONT_CLASS)) all.add(v);
  return [...all].join(" ");
}