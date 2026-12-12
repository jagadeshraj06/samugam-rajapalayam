import type { Metadata } from "next";
import { Manrope, Noto_Sans_Tamil, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { COMMUNITY_LOGO_IMAGE } from "@/lib/brand-logo";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  variable: "--font-noto-tamil",
  subsets: ["tamil"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f4f1ea",
};

export const metadata: Metadata = {
  title: {
    default: "24 மனை தெலுங்கு செட்டியார் சமூகம்",
    template: "%s · 24 மனை சமூகம்",
  },
  description:
    "Community accounts for 24 மனை தெலுங்கு செட்டியார் சமூகம், Rajapalayam — members, tax, rent, ledger, loans and festivals.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon-48.png", type: "image/png", sizes: "48x48" },
      { url: "/favicon-32.png", type: "image/png", sizes: "32x32" },
    ],
    shortcut: "/favicon-48.png",
    apple: [
      {
        url: "/icons/app-icon-180.png",
        type: "image/png",
        sizes: "180x180",
      },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ta"
      className={`${manrope.variable} ${notoTamil.variable} ${geistMono.variable} h-full bg-cream antialiased`}
    >
      <head>
        <link
          rel="preload"
          as="image"
          href={COMMUNITY_LOGO_IMAGE.src}
          type="image/png"
        />
      </head>
      <body className="flex min-h-dvh flex-col bg-cream font-sans text-foreground">
        {children}
        <Toaster
          position="top-center"
          richColors
          mobileOffset={{ top: "4rem", bottom: "5.5rem" }}
        />
      </body>
    </html>
  );
}
