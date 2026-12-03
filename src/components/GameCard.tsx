"use client";

import Link from "next/link";
import { ArrowBigUp, MessageSquare, Play } from "lucide-react";
import { Game } from "@/types/playforge";
import { usePlayForge } from "@/context/PlayForgeContext";

const STATUS_BADGE: Record<string, string> = {
  "Playable Demo": "bg-[var(--accent-soft)] text-[var(--accent)]",
  Released: "bg-[var(--success-soft)] text-[var(--success)]",
  "In Development": "bg-[var(--warning-soft)] text-[var(--warning)]",
  "Game Jam": "bg-[var(--bg-muted)] text-[var(--text-muted)]",
};

export function GameCard({ game }: { game: Game }) {
  const { getDeveloper, toggleUpvote, hasUpvoted } = usePlayForge();
  const dev = getDeveloper(game.devHandle);
  const upvoted = hasUpvoted(game);

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-3xl bg-[var(--bg-elevated)] transition hover:-translate-y-0.5">
      <div>
        <Link
          href={`/games/${game.slug}`}
          className="relative block aspect-video w-full overflow-hidden bg-[var(--bg-muted)]"
        >
          <img
            src={game.coverUrl}
            alt={`${game.title} cover artwork`}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />

          <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
            {game.embedUrl && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                <Play className="h-3 w-3 fill-current" />
                Play Live
              </span>
            )}
          </div>
        </Link>

        <div className="p-6 pb-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                STATUS_BADGE[game.status] ??
                "bg-[var(--bg-muted)] text-[var(--text-muted)]"
              }`}
            >
              {game.status}
            </span>
            <span className="rounded-full bg-[var(--bg-muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
              {game.genre}
            </span>
          </div>

          <div className="mt-3.5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-xl font-bold text-[var(--text)]">
                <Link
                  href={`/games/${game.slug}`}
                  className="transition hover:text-[var(--accent)]"
                >
                  {game.title}
                </Link>
              </h3>
              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--text-muted)]">
                {game.tagline}
              </p>
            </div>

            <button
              type="button"
              onClick={() => toggleUpvote(game.id)}
              aria-label={
                upvoted
                  ? `Remove upvote from ${game.title}`
                  : `Upvote ${game.title}`
              }
              className={`flex shrink-0 flex-col items-center justify-center rounded-2xl px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                upvoted
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--bg-muted)] text-[var(--text)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
              }`}
            >
              <ArrowBigUp
                className={`h-4 w-4 ${upvoted ? "fill-current" : ""}`}
              />
              <span>{game.upvotes}</span>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {game.platforms.slice(0, 3).map((platform) => (
              <span
                key={platform}
                className="rounded-lg bg-[var(--bg-muted)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]"
              >
                {platform}
              </span>
            ))}
            {game.platforms.length > 3 && (
              <span className="rounded-lg px-1.5 py-0.5 text-[11px] text-[var(--text-subtle)]">
                +{game.platforms.length - 3}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] px-6 py-3.5 text-xs text-[var(--text-muted)]">
        {dev ? (
          <Link
            href={`/devs/${dev.handle}`}
            className="flex items-center gap-2 font-medium transition hover:text-[var(--accent)]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[10px] font-bold text-[var(--accent)]">
              {dev.avatarInitials}
            </span>
            <span className="text-[var(--text)]">{dev.name}</span>
          </Link>
        ) : (
          <span>@{game.devHandle}</span>
        )}

        <Link
          href={`/games/${game.slug}#comments`}
          className="inline-flex items-center gap-1 font-medium text-[var(--text-subtle)] transition hover:text-[var(--text)]"
        >
          <MessageSquare className="h-3.5 w-3.5" />
          <span>{game.comments.length}</span>
        </Link>
      </div>
    </article>
  );
}
