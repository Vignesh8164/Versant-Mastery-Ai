import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Toaster } from "@/components/ui/toaster";
import { PwaManager } from "@/components/pwa/pwa-manager";

// NOTE: We intentionally use a system font stack (no next/font/google) so the
// app builds and runs fully OFFLINE — Google Fonts would require a network
// fetch at build/dev startup.

export const metadata: Metadata = {
  title: "Versant Mastery AI — English Speaking Coach",
  description:
    "AI-powered English speaking improvement platform for Pearson Versant test preparation. 100% local, offline-first, no paid APIs.",
  applicationName: "Versant Mastery AI",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Versant",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1120" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <Providers>
          {children}
          <PwaManager />
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
