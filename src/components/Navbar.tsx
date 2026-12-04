"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gamepad2,
  Plus,
  Users,
  Trophy,
  Flame,
  Search,
  Sun,
  Moon,
  LogIn,
  User,
} from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";
import { SearchModal } from "@/components/SearchModal";

export function Navbar() {
  const pathname = usePathname();
  const { currentUser, hydrated, openAuthModal } = usePlayForge();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem("devplay-color-scheme");
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
      document.documentElement.setAttribute("data-theme", saved);
    } else {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      setTheme(prefersDark ? "dark" : "light");
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      window.localStorage.setItem("devplay-color-scheme", next);
    } catch {
      // ignore
    }
  };

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
      active
        ? "bg-[var(--bg-elevated)] font-semibold text-[var(--text)]"
        : "text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text)]"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[82rem] items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-7">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-extrabold tracking-tight text-[var(--text)] focus:outline-none"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-black text-white">
              DP
            </span>
            <span className="text-lg">DevPlay</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            <Link href="/" className={navLinkClass(pathname === "/")}>
              <Gamepad2 className="h-4 w-4 opacity-75" />
              <span>Games</span>
            </Link>
            <Link
              href="/devs"
              className={navLinkClass(pathname.startsWith("/devs"))}
            >
              <Users className="h-4 w-4 opacity-75" />
              <span>Developers</span>
            </Link>
            <Link
              href="/leaderboard"
              className={navLinkClass(pathname.startsWith("/leaderboard"))}
            >
              <Trophy className="h-4 w-4 opacity-75" />
              <span>Leaderboard</span>
            </Link>
            <Link
              href="/jams"
              className={navLinkClass(pathname.startsWith("/jams"))}
            >
              <Flame className="h-4 w-4 opacity-75" />
              <span>Jams</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 rounded-full bg-[var(--bg-elevated)] px-3.5 py-1.5 text-sm text-[var(--text-muted)] transition hover:text-[var(--text)]"
            aria-label="Search DevPlay"
          >
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded-full bg-[var(--bg-muted)] px-2 py-0.5 text-[11px] font-medium sm:inline">
              ⌘K
            </kbd>
          </button>

          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-strong)] active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Submit Game</span>
          </Link>

          {hydrated && currentUser ? (
            <div className="flex items-center gap-1.5">
              <Link
                href={`/devs/${currentUser.handle}`}
                className="hidden items-center gap-2 rounded-full bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--bg-muted)] sm:inline-flex"
                title="View your developer profile"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[10px] font-bold text-[var(--accent)]">
                  {currentUser.avatarInitials}
                </span>
                <span className="max-w-[105px] truncate">
                  @{currentUser.handle}
                </span>
              </Link>
              <button
                type="button"
                onClick={openAuthModal}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] transition hover:text-[var(--text)]"
                title="Switch developer account"
                aria-label="Switch developer account"
              >
                <User className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--bg-muted)]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)] transition hover:text-[var(--text)]"
            aria-label={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            title={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
