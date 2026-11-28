import type { Metadata, Viewport } from "next";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sahara · सहारा — voice exercise companion for elders",
  description:
    "Sahara calls elders every morning, guides a 10-minute home exercise session in Hindi, and sends a WhatsApp update to family.",
};

export const viewport: Viewport = {
  themeColor: "#b9471b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hi-IN" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 md:pb-12">{children}</main>
        <footer className="hidden border-t border-border py-6 text-center text-sm text-muted-foreground md:block">
          Sahara is an exercise coach, not a doctor. It never gives medical advice. · सहारा डॉक्टर नहीं, कसरत की साथी है।
        </footer>
      </body>
    </html>
  );
}
