import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import { I18nProvider } from "@/components/i18n-provider";
import { uiLocaleDir, uiLocaleHtmlLang, UI_LOCALE_COOKIE } from "@/lib/i18n";
import { resolveServerUiLocale } from "@/lib/i18n/default-ui-locale";
import { activeFontFamilyClass, fontVariablesForUiLocale } from "@/lib/i18n/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Sahara", template: "%s · Sahara" },
  description:
    "Sahara calls Papa ji on any phone at 7:15 AM, guides Dr. Neha Mehta's knee and mobility routine, and keeps Rohit reassured in Bengaluru. An exercise companion, not a doctor.",
  openGraph: {
    title: "Sahara — Rohit in Bengaluru, Papa ji in Indore",
    description: "7:15 AM voice and video companion. Press 9 or say Ruko to stop. Exercise companion, not a doctor.",
    images: [{ url: "/media/gemini/hero-papaji-veranda.jpg", width: 1280, height: 720, alt: "Papa ji on the veranda in Indore" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#F6F0E6",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const jar = await cookies();
  const h = await headers();
  const pathname = h.get("x-pathname") ?? "/";
  const initialLocale = resolveServerUiLocale(jar.get(UI_LOCALE_COOKIE)?.value, pathname);
  const lang = uiLocaleHtmlLang(initialLocale);
  const dir = uiLocaleDir(initialLocale);
  return (
    <html
      lang={lang}
      dir={dir}
      className={`${fontVariablesForUiLocale(initialLocale)} h-full antialiased`}
    >
      <body className={`min-h-full overflow-x-clip ${activeFontFamilyClass(initialLocale)}`}>
        <I18nProvider initialLocale={initialLocale}>{children}</I18nProvider>
      </body>
    </html>
  );
}