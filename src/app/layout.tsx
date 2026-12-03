import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { PlayForgeProvider } from "@/context/PlayForgeContext";
import { AppShell } from "@/components/AppShell";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://devplay.mycampus.ph"),
  title: "DevPlay — Indie Game Showcase & Playable Hub",
  description:
    "Discover, play, upvote, and showcase indie games built by developers around the world.",
  openGraph: {
    siteName: "DevPlay",
    title: "DevPlay — Indie Game Showcase & Playable Hub",
    description:
      "Discover, play, upvote, and showcase indie games built by developers around the world.",
    url: "https://devplay.mycampus.ph",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var s=localStorage.getItem('devplay-color-scheme');if(s==='light'||s==='dark'){document.documentElement.setAttribute('data-theme',s);}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)] antialiased selection:bg-[var(--accent-soft)] selection:text-[var(--accent)]">
        <Suspense fallback={<div className="min-h-screen bg-[var(--bg)]" />}>
          <PlayForgeProvider>
            <AppShell>{children}</AppShell>
          </PlayForgeProvider>
        </Suspense>
      </body>
    </html>
  );
}
