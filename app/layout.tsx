import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import { EVENT } from "@/lib/content";
import "./globals.css";

/**
 * Type.
 *
 * Geist carries the interface. A serif is a deliberate exception here rather
 * than a default: the wordmark is the only thing on screen for the first two
 * seconds of the page and it has to read as an engraved plate, which a
 * geometric sans cannot do. Playfair Display italic is doing one job, in one
 * place, at one size.
 */
const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: EVENT.seoTitle,
  description: EVENT.seoDescription,
  openGraph: {
    title: EVENT.seoTitle,
    description: EVENT.seoDescription,
    images: [{ url: "/kv/hero.webp", width: 1920, height: 1080 }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: EVENT.seoTitle,
    description: EVENT.seoDescription,
    images: ["/kv/hero.webp"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#04101f",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${geistMono.variable} ${playfair.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
