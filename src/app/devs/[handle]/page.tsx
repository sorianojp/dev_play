"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Globe,
  Code2,
  Gamepad2,
  UserPlus,
  UserCheck,
  Pencil,
  Check,
  Plus,
} from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";
import { GameCard } from "@/components/GameCard";

export default function DeveloperProfilePage() {
  const params = useParams<{ handle: string }>();
  const {
    getDeveloper,
    games,
    currentUser,
    followedHandles,
    toggleFollowDev,
    updateCurrentProfile,
  } = usePlayForge();

  const dev = getDeveloper(params.handle);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(dev?.name ?? "");
  const [tagline, setTagline] = useState(dev?.tagline ?? "");
  const [bio, setBio] = useState(dev?.bio ?? "");
  const [location, setLocation] = useState(dev?.location ?? "");

  if (!dev) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-[var(--text)]">
          Developer not found
        </h1>
        <Link
          href="/devs"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-[var(--bg-muted)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Developers
        </Link>
      </div>
    );
  }

  const devGames = games.filter((g) => g.devHandle === dev.handle);
  const totalUpvotes = devGames.reduce((sum, g) => sum + g.upvotes, 0);
  const isMe = currentUser?.handle === dev.handle;
  const isFollowing = followedHandles.includes(dev.handle);

  const startEdit = () => {
    setName(dev.name);
    setTagline(dev.tagline);
    setBio(dev.bio);
    setLocation(dev.location);
    setEditing(true);
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentProfile({
      name: name.trim() || dev.name,
      tagline: tagline.trim(),
      bio: bio.trim(),
      location: location.trim(),
    });
    setEditing(false);
  };

  return (
    <div className="mx-auto max-w-[82rem] px-5 py-8 sm:px-6 lg:px-8">
      <Link
        href="/devs"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-muted)] transition hover:text-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" />
        All Developers
      </Link>

      {/* Profile Header Card */}
      <section className="rounded-3xl bg-[var(--bg-elevated)] p-7 sm:p-8">
        {!editing ? (
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-2xl font-extrabold text-white">
                {dev.avatarInitials}
              </div>
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
                    {dev.name}
                  </h1>
                  <span className="rounded-full bg-[var(--bg-muted)] px-3 py-0.5 font-mono text-xs font-medium text-[var(--text-muted)]">
                    @{dev.handle}
                  </span>
                </div>
                <p className="mt-1.5 text-base font-semibold text-[var(--accent)]">
                  {dev.tagline}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
                  {dev.bio}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-[var(--text-subtle)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {dev.location}
                  </span>
                  {dev.website && (
                    <a
                      href={dev.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      Website
                    </a>
                  )}
                  {dev.github && (
                    <a
                      href={dev.github}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
                    >
                      <Code2 className="h-3.5 w-3.5" />
                      GitHub
                    </a>
                  )}
                  {dev.itchUrl && (
                    <a
                      href={dev.itchUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
                    >
                      <Gamepad2 className="h-3.5 w-3.5" />
                      itch.io
                    </a>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {dev.badges.map((b) => (
                    <span
                      key={b}
                      className="rounded-full bg-[var(--accent-soft)] px-3 py-0.5 text-xs font-semibold text-[var(--accent)]"
                    >
                      {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-stretch gap-3 sm:flex-row md:flex-col">
              {isMe ? (
                <>
                  <button
                    type="button"
                    onClick={startEdit}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--bg-muted)] px-4 py-2.5 text-xs font-semibold text-[var(--text)] transition hover:opacity-85"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Profile
                  </button>
                  <Link
                    href="/submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-strong)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Submit New Game
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleFollowDev(dev.handle)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-5 py-2.5 text-sm font-semibold transition ${
                    isFollowing
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "bg-[var(--accent)] text-white hover:bg-[var(--accent-strong)]"
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <UserCheck className="h-4 w-4" />
                      Following
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Follow
                    </>
                  )}
                </button>
              )}

              <div className="grid grid-cols-3 gap-3 rounded-2xl bg-[var(--bg)] p-3.5 text-center">
                <div>
                  <div className="text-base font-extrabold text-[var(--text)]">
                    {devGames.length}
                  </div>
                  <div className="text-[11px] text-[var(--text-subtle)]">
                    Games
                  </div>
                </div>
                <div>
                  <div className="text-base font-extrabold text-[var(--accent)]">
                    {totalUpvotes}
                  </div>
                  <div className="text-[11px] text-[var(--text-subtle)]">
                    Upvotes
                  </div>
                </div>
                <div>
                  <div className="text-base font-extrabold text-[var(--text)]">
                    {dev.followers}
                  </div>
                  <div className="text-[11px] text-[var(--text-subtle)]">
                    Followers
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={saveEdit} className="max-w-2xl space-y-4">
            <h2 className="text-lg font-extrabold text-[var(--text)]">
              Edit Your Profile
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                  Display Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                  Location
                </label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Tagline
              </label>
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Bio
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-strong)]"
              >
                <Check className="h-4 w-4" />
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="rounded-2xl bg-[var(--bg-muted)] px-5 py-2.5 text-sm font-semibold text-[var(--text)]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Shipped Games */}
      <section className="mt-10">
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
          Showcased Games ({devGames.length})
        </h2>
        {devGames.length > 0 ? (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {devGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-3xl bg-[var(--bg-elevated)] p-12 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              No games showcased yet.
            </p>
            {isMe && (
              <Link
                href="/submit"
                className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-strong)]"
              >
                <Plus className="h-4 w-4" />
                Submit Your First Game
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
