"use client";

import Link from "next/link";
import { MapPin, UserCheck, UserPlus, Gamepad2, ArrowBigUp } from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";

export default function DevelopersPage() {
  const { developers, games, currentUser, followedHandles, toggleFollowDev } =
    usePlayForge();

  return (
    <div className="mx-auto max-w-[82rem] px-5 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
            Indie Developers
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Meet the solo devs and small studios shipping playable worlds on
            DevPlay.
          </p>
        </div>
        <span className="rounded-full bg-[var(--bg-elevated)] px-3.5 py-1.5 font-mono text-xs font-semibold text-[var(--text-muted)]">
          {developers.length} creators
        </span>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        {developers.map((dev) => {
          const devGames = games.filter((g) => g.devHandle === dev.handle);
          const totalUpvotes = devGames.reduce((sum, g) => sum + g.upvotes, 0);
          const isFollowing = followedHandles.includes(dev.handle);
          const isMe = currentUser?.handle === dev.handle;

          return (
            <article
              key={dev.handle}
              className="flex flex-col justify-between rounded-3xl bg-[var(--bg-elevated)] p-7 transition hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <Link
                    href={`/devs/${dev.handle}`}
                    className="flex min-w-0 items-center gap-3.5"
                  >
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-lg font-extrabold text-white">
                      {dev.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-[var(--text)] hover:text-[var(--accent)]">
                        {dev.name}
                      </h2>
                      <div className="flex items-center gap-2 text-xs text-[var(--text-subtle)]">
                        <span className="font-mono">@{dev.handle}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {dev.location}
                        </span>
                      </div>
                    </div>
                  </Link>

                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => toggleFollowDev(dev.handle)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                        isFollowing
                          ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "bg-[var(--accent)] text-white hover:bg-[var(--accent-strong)]"
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          Following
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          Follow
                        </>
                      )}
                    </button>
                  )}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[var(--text-muted)]">
                  {dev.tagline}
                </p>

                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {dev.badges.map((badge) => (
                    <span
                      key={badge}
                      className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[var(--border)] pt-4 text-xs text-[var(--text-muted)]">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <Gamepad2 className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <strong className="text-[var(--text)]">
                      {devGames.length}
                    </strong>{" "}
                    {devGames.length === 1 ? "game" : "games"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ArrowBigUp className="h-4 w-4 text-[var(--accent)]" />
                    <strong className="text-[var(--text)]">
                      {totalUpvotes}
                    </strong>{" "}
                    upvotes
                  </span>
                  <span>
                    <strong className="text-[var(--text)]">
                      {dev.followers}
                    </strong>{" "}
                    followers
                  </span>
                </div>

                <Link
                  href={`/devs/${dev.handle}`}
                  className="font-semibold text-[var(--accent)] hover:underline"
                >
                  View Portfolio →
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
