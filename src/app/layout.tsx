import type { Metadata, Viewport } from "next";
import { Inter, Mukta } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const mukta = Mukta({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mukta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sahara · सहारा — daily exercise calls for parents",
  description:
    "Sahara phones your parent every morning, guides safe home exercises in Hindi, and sends you a WhatsApp update from Indore to anywhere in India.",
};

export const viewport: Viewport = {
  themeColor: "#0D7C66",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="hi-IN" className={`${inter.variable} ${mukta.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#FAF6F1] font-sans text-[#2A2118]">{children}</body>
    </html>
  );
}