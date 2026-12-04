"use client";

import Link from "next/link";
import { Flame, Calendar, Plus, Gamepad2 } from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";
import { GameCard } from "@/components/GameCard";

export default function JamsPage() {
  const { jams, games } = usePlayForge();

  return (
    <div className="mx-auto max-w-[82rem] px-5 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            <Flame className="h-3.5 w-3.5" />
            Community Events
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
            Game Jams
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Build a game around a theme, submit your playable entry, and vote on
            community creations.
          </p>
        </div>

        <Link
          href="/submit"
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-strong)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Submit Jam Entry
        </Link>
      </div>

      {jams.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-[var(--bg-elevated)] p-14 text-center">
          <Gamepad2 className="mx-auto h-8 w-8 text-[var(--accent)]" />
          <h2 className="mt-3 text-lg font-extrabold text-[var(--text)]">
            No active Game Jams yet
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Check back soon for upcoming themed jams — or tag your game as a
            &ldquo;Game Jam&rdquo; release when submitting.
          </p>
        </div>
      ) : (
        <div className="mt-10 space-y-12">
          {jams.map((jam) => {
            const entries = games.filter((g) => g.jamSlug === jam.slug);
            return (
              <section
                key={jam.slug}
                className="rounded-3xl bg-[var(--bg-elevated)] p-7 sm:p-8"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                          jam.status === "Active"
                            ? "bg-[var(--success-soft)] text-[var(--success)]"
                            : jam.status === "Upcoming"
                            ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "bg-[var(--bg-muted)] text-[var(--text-muted)]"
                        }`}
                      >
                        {jam.status}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[var(--text-subtle)]">
                        <Calendar className="h-3.5 w-3.5" />
                        {jam.startsAt} → {jam.endsAt}
                      </span>
                    </div>
                    <h2 className="mt-3 text-2xl font-extrabold text-[var(--text)]">
                      {jam.title}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-[var(--accent)]">
                      Theme: {jam.theme}
                    </p>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
                      {jam.description}
                    </p>
                  </div>

                  {jam.status !== "Ended" && (
                    <Link
                      href="/submit"
                      className="rounded-2xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-strong)]"
                    >
                      Enter This Jam
                    </Link>
                  )}
                </div>

                <div className="mt-6 border-t border-[var(--border)] pt-6">
                  <h3 className="text-sm font-bold text-[var(--text)]">
                    Submitted Entries ({entries.length})
                  </h3>
                  {entries.length === 0 ? (
                    <p className="mt-3 text-xs text-[var(--text-subtle)]">
                      No entries yet — be the first to submit a game for this jam!
                    </p>
                  ) : (
                    <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                      {entries.map((game) => (
                        <GameCard key={game.id} game={game} />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
