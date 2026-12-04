"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { AuthModal } from "@/components/AuthModal";
import Link from "next/link";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isEmbedRoute = pathname.startsWith("/play/");

  if (isEmbedRoute) {
    return <main className="flex-1">{children}</main>;
  }

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <footer className="mt-24 bg-[#0b0f14] text-white/70">
        <div className="mx-auto flex max-w-[82rem] flex-col items-center justify-between gap-4 px-5 py-10 text-sm sm:flex-row sm:px-6 lg:px-8">
          <p>
            <strong className="font-semibold text-white">DevPlay</strong>:
            Free indie game showcase &amp; playable browser hub.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/" className="transition hover:text-white">
              Discover
            </Link>
            <Link href="/devs" className="transition hover:text-white">
              Developers
            </Link>
            <Link href="/leaderboard" className="transition hover:text-white">
              Leaderboard
            </Link>
            <Link href="/jams" className="transition hover:text-white">
              Game Jams
            </Link>
            <Link href="/submit" className="transition hover:text-white">
              Submit a Game
            </Link>
            <Link href="/privacy" className="transition hover:text-white">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
      <AuthModal />
    </>
  );
}
