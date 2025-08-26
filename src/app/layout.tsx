import type React from "react";
import type { Metadata } from "next";
import "./globals.css";
import { Inter, Lexend, Spectral } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import { Suspense } from "react";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const lexend = Lexend({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || '';

export const metadata: Metadata = {
  title: {
    default: "Gamestash - Level Up Your Gaming Experience",
    template: "%s | Gamestash"
  },
  description:
    "Level Up Your Gaming Experience. Discover, buy, and get inspired by premium, hand-picked gaming setups from the world's best creators.",
  keywords: [
    "gaming setups",
    "gaming gear",
    "gaming accessories",
    "gaming marketplace",
    "gaming equipment",
    "pc builds",
    "gaming peripherals"
  ],
  authors: [{ name: "Gamestash Team" }],
  creator: "Gamestash",
  publisher: "Gamestash",
  metadataBase: new URL(SITE_URL),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    title: 'Gamestash - Level Up Your Gaming Experience',
    description: 'Discover, buy, and get inspired by premium, hand-picked gaming setups from the world\'s best creators.',
    siteName: 'Gamestash',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Gamestash - Level Up Your Gaming Experience',
    description: 'Discover, buy, and get inspired by premium, hand-picked gaming setups from the world\'s best creators.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code', // Replace with actual verification code
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${lexend.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <Toaster />
          <Suspense fallback={null}>{children}</Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
