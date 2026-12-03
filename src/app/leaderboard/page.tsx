"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Trophy, ArrowBigUp, Play, MessageSquare, Users, Gamepad2 } from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";

export default function LeaderboardPage() {
  const { games, developers, getDeveloper } = usePlayForge();
  const [tab, setTab] = useState<"games" | "devs">("games");

  const rankedGames = useMemo(() => {
    return [...games].sort((a, b) => {
      const scoreA = a.upvotes * 3 + (a.plays ?? 0) + a.comments.length * 2;
      const scoreB = b.upvotes * 3 + (b.plays ?? 0) + b.comments.length * 2;
      return scoreB - scoreA;
    });
  }, [games]);

  const rankedDevs = useMemo(() => {
    return developers
      .map((dev) => {
        const devGames = games.filter((g) => g.devHandle === dev.handle);
        const totalUpvotes = devGames.reduce((s, g) => s + g.upvotes, 0);
        const totalPlays = devGames.reduce((s, g) => s + (g.plays ?? 0), 0);
        const score = totalUpvotes * 3 + totalPlays + dev.followers * 2 + devGames.length * 10;
        return { dev, gameCount: devGames.length, totalUpvotes, totalPlays, score };
      })
      .sort((a, b) => b.score - a.score);
  }, [developers, games]);

  const rankBadge = (idx: number) => {
    if (idx === 0) return "bg-amber-400/20 text-amber-500";
    if (idx === 1) return "bg-slate-400/20 text-slate-400";
    if (idx === 2) return "bg-orange-400/20 text-orange-400";
    return "bg-[var(--bg-muted)] text-[var(--text-subtle)]";
  };

  return (
    <div className="mx-auto max-w-[82rem] px-5 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            <Trophy className="h-3.5 w-3.5" />
            Community Rankings
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
            DevPlay Leaderboard
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Top showcased games and indie developers ranked by upvotes, browser
            plays, and community activity.
          </p>
        </div>

        <div className="inline-flex rounded-2xl bg-[var(--bg-muted)] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab("games")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 transition ${
              tab === "games"
                ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            Top Games ({rankedGames.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("devs")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 transition ${
              tab === "devs"
                ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Top Developers ({rankedDevs.length})
          </button>
        </div>
      </div>

      <div className="mt-8 space-y-3">
        {tab === "games" ? (
          rankedGames.length === 0 ? (
            <div className="rounded-3xl bg-[var(--bg-elevated)] p-14 text-center">
              <p className="text-base font-bold text-[var(--text)]">
                No games ranked yet.
              </p>
              <Link
                href="/submit"
                className="mt-4 inline-block rounded-2xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Submit the First Game
              </Link>
            </div>
          ) : (
            rankedGames.map((game, idx) => {
              const dev = getDeveloper(game.devHandle);
              return (
                <Link
                  key={game.id}
                  href={`/games/${game.slug}`}
                  className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-[var(--bg-elevated)] p-5 transition hover:-translate-y-0.5 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-extrabold ${rankBadge(
                        idx
                      )}`}
                    >
                      #{idx + 1}
                    </span>
                    <img
                      src={game.coverUrl}
                      alt={game.title}
                      className="h-14 w-24 shrink-0 rounded-xl bg-[var(--bg-muted)] object-cover"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-base font-bold text-[var(--text)]">
                          {game.title}
                        </h2>
                        <span className="rounded-full bg-[var(--bg-muted)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
                          {game.genre}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-muted)]">
                        by {dev?.name ?? `@${game.devHandle}`} · {game.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4 text-xs font-semibold text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[var(--accent)]">
                      <ArrowBigUp className="h-4 w-4 fill-current" />
                      {game.upvotes}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Play className="h-3.5 w-3.5" />
                      {game.plays ?? 0} plays
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {game.comments.length}
                    </span>
                  </div>
                </Link>
              );
            })
          )
        ) : rankedDevs.length === 0 ? (
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-14 text-center text-sm text-[var(--text-muted)]">
            No developers registered yet.
          </div>
        ) : (
          rankedDevs.map(({ dev, gameCount, totalUpvotes, totalPlays }, idx) => (
            <Link
              key={dev.handle}
              href={`/devs/${dev.handle}`}
              className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-[var(--bg-elevated)] p-5 transition hover:-translate-y-0.5 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 items-center gap-4">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-extrabold ${rankBadge(
                    idx
                  )}`}
                >
                  #{idx + 1}
                </span>
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-sm font-extrabold text-white">
                  {dev.avatarInitials}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="truncate text-base font-bold text-[var(--text)]">
                      {dev.name}
                    </h2>
                    <span className="font-mono text-xs text-[var(--text-subtle)]">
                      @{dev.handle}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-[var(--text-muted)]">
                    {dev.tagline}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-4 text-xs font-semibold text-[var(--text-muted)]">
                <span>
                  <strong className="text-[var(--text)]">{gameCount}</strong>{" "}
                  {gameCount === 1 ? "game" : "games"}
                </span>
                <span className="text-[var(--accent)]">
                  ▲ {totalUpvotes} upvotes
                </span>
                <span>{totalPlays} plays</span>
                <span>{dev.followers} followers</span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
