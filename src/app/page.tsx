"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Play,
  Flame,
  Clock,
  MessageSquare,
  SlidersHorizontal,
  X,
  ArrowRight,
  Plus,
} from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";
import { GameCard } from "@/components/GameCard";
import { ALL_GENRES, ALL_PLATFORMS, Genre, Platform } from "@/types/playforge";

type SortMode = "top" | "newest" | "discussed";

export default function HomePage() {
  const { games, developers } = usePlayForge();

  const [query, setQuery] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<Genre | "All">("All");
  const [selectedPlatform, setSelectedPlatform] = useState<Platform | "All">("All");
  const [playableOnly, setPlayableOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortMode>("top");

  const spotlight = useMemo(
    () => games.find((g) => g.featured && g.embedUrl) ?? games[0],
    [games]
  );

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();

    return [...games]
      .filter((game) => {
        if (selectedGenre !== "All" && game.genre !== selectedGenre) return false;
        if (
          selectedPlatform !== "All" &&
          !game.platforms.includes(selectedPlatform)
        ) {
          return false;
        }
        if (playableOnly && !game.embedUrl) return false;
        if (q) {
          const hay = [
            game.title,
            game.tagline,
            game.genre,
            game.engine,
            game.devHandle,
            ...game.tags,
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "top") return b.upvotes - a.upvotes;
        if (sortBy === "discussed") return b.comments.length - a.comments.length;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [games, query, selectedGenre, selectedPlatform, playableOnly, sortBy]);

  const totalUpvotes = useMemo(
    () => games.reduce((sum, g) => sum + g.upvotes, 0),
    [games]
  );
  const playableCount = useMemo(
    () => games.filter((g) => Boolean(g.embedUrl)).length,
    [games]
  );

  const hasFilters =
    query.trim() !== "" ||
    selectedGenre !== "All" ||
    selectedPlatform !== "All" ||
    playableOnly;

  const clearFilters = () => {
    setQuery("");
    setSelectedGenre("All");
    setSelectedPlatform("All");
    setPlayableOnly(false);
  };

  return (
    <div>
      {/* DevPath-style Editorial Hero */}
      <section>
        <div className="mx-auto max-w-[82rem] px-5 pt-8 pb-8 sm:px-6 sm:pt-12 sm:pb-10 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="text-4xl font-extrabold tracking-tight text-[var(--text)] sm:text-6xl">
                <span className="font-normal text-[var(--text-muted)]">
                  Showcase indie
                </span>{" "}
                games{" "}
                <span className="font-normal text-[var(--text-muted)]">and</span>{" "}
                <span className="text-[var(--accent)]">play them live</span>.
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--text-muted)]">
                Discover{" "}
                <strong className="text-[var(--text)]">
                  Arcade, Metroidvania, Roguelike, Cozy, and Puzzle
                </strong>{" "}
                titles built by independent developers, launch playable browser
                demos, and share community feedback.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {spotlight && (
                  <Link
                    href={`/games/${spotlight.slug}`}
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] px-7 py-3.5 text-base font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[var(--accent-strong)] active:scale-[0.98]"
                  >
                    <span>Play Featured Demo</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link
                  href="/submit"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[var(--bg-muted)] px-7 py-3.5 text-base font-semibold text-[var(--text)] transition hover:-translate-y-0.5 hover:bg-[var(--bg-elevated)] active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4 opacity-75" />
                  <span>Submit Your Game</span>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-[var(--text-muted)]">
                <span>
                  <strong className="font-bold text-[var(--text)]">
                    {games.length}
                  </strong>{" "}
                  showcased games
                </span>
                <span>
                  <strong className="font-bold text-[var(--accent)]">
                    {playableCount}
                  </strong>{" "}
                  playable in browser
                </span>
                <span>
                  <strong className="font-bold text-[var(--text)]">
                    {totalUpvotes.toLocaleString()}
                  </strong>{" "}
                  community upvotes · {developers.length} devs
                </span>
              </div>
            </div>

            {spotlight && (
              <div className="lg:col-span-5">
                <Link
                  href={`/games/${spotlight.slug}`}
                  className="group block overflow-hidden rounded-3xl bg-[var(--bg-elevated)] transition hover:-translate-y-0.5"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-[var(--bg-muted)]">
                    <img
                      src={spotlight.coverUrl}
                      alt={spotlight.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute left-4 top-4 inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-semibold text-white shadow-sm">
                      <Play className="h-3 w-3 fill-current" />
                      Featured Demo
                    </span>
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-semibold text-[var(--accent)]">
                        {spotlight.genre} · {spotlight.engine}
                      </span>
                      <span className="font-mono font-semibold text-[var(--text-subtle)]">
                        ▲ {spotlight.upvotes}
                      </span>
                    </div>
                    <h2 className="mt-3 text-xl font-bold text-[var(--text)] group-hover:text-[var(--accent)]">
                      {spotlight.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-sm text-[var(--text-muted)]">
                      {spotlight.tagline}
                    </p>
                  </div>
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-[82rem] px-5 py-8 sm:px-6 lg:px-8">
        <section aria-labelledby="showcase-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="showcase-heading"
                className="text-2xl font-extrabold tracking-tight text-[var(--text)] sm:text-3xl"
              >
                Community Showcase
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                Filter by genre, platform, or instant browser-playable demos.
              </p>
            </div>
            <Link
              href="/devs"
              className="text-sm font-semibold text-[var(--accent)] hover:underline"
            >
              Browse all developers →
            </Link>
          </div>

          {/* Search, Playable Toggle, Platform & Segmented Sort */}
          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search games, tags, engines (Godot, Unity, HTML5), or developers..."
                className="w-full rounded-2xl bg-[var(--bg-elevated)] py-3 pl-11 pr-4 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPlayableOnly((v) => !v)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  playableOnly
                    ? "bg-[var(--accent)] text-white shadow-sm"
                    : "bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Playable in Browser
              </button>

              <div className="relative inline-flex items-center">
                <SlidersHorizontal className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-[var(--text-subtle)]" />
                <select
                  aria-label="Filter by platform"
                  value={selectedPlatform}
                  onChange={(e) =>
                    setSelectedPlatform(e.target.value as Platform | "All")
                  }
                  className="min-h-10 rounded-full bg-[var(--bg-elevated)] py-2 pl-9 pr-8 text-xs font-semibold text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                >
                  <option value="All">All Platforms</option>
                  {ALL_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div className="inline-flex items-center gap-1 rounded-2xl bg-[var(--bg-muted)] p-1">
                <button
                  type="button"
                  onClick={() => setSortBy("top")}
                  className={`inline-flex min-h-9 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    sortBy === "top"
                      ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <Flame className="h-3.5 w-3.5 opacity-75" />
                  Top
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("newest")}
                  className={`inline-flex min-h-9 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    sortBy === "newest"
                      ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <Clock className="h-3.5 w-3.5 opacity-75" />
                  New
                </button>
                <button
                  type="button"
                  onClick={() => setSortBy("discussed")}
                  className={`inline-flex min-h-9 items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    sortBy === "discussed"
                      ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <MessageSquare className="h-3.5 w-3.5 opacity-75" />
                  Discussed
                </button>
              </div>
            </div>
          </div>

          {/* Genre Pills (DevPath exact pattern) */}
          <div
            className="mt-5 flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter games by genre"
          >
            <button
              type="button"
              onClick={() => setSelectedGenre("All")}
              className={`min-h-10 rounded-full px-4 py-2 text-xs font-semibold transition ${
                selectedGenre === "All"
                  ? "bg-[var(--accent)] text-white shadow-sm"
                  : "bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              All ({games.length})
            </button>
            {ALL_GENRES.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(genre)}
                className={`min-h-10 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  selectedGenre === genre
                    ? "bg-[var(--accent)] text-white shadow-sm"
                    : "bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {genre}
              </button>
            ))}

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold text-[var(--danger)] transition hover:bg-[var(--danger-soft)]"
              >
                <X className="h-3.5 w-3.5" />
                Clear filters
              </button>
            )}
          </div>

          {/* Games Grid */}
          <div className="mt-6">
            <div className="mb-4 text-xs font-medium text-[var(--text-subtle)]">
              Showing{" "}
              <strong className="text-[var(--text)]">
                {filteredGames.length}
              </strong>{" "}
              {filteredGames.length === 1 ? "game" : "games"}
            </div>

            {filteredGames.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredGames.map((game) => (
                  <GameCard key={game.id} game={game} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-3xl bg-[var(--bg-elevated)] px-6 py-16 text-center">
                <p className="text-base font-bold text-[var(--text)]">
                  {games.length === 0
                    ? "No games showcased yet."
                    : "No games match those filters yet."}
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  {games.length === 0
                    ? "Create a developer account and be the first to publish a game on DevPlay."
                    : "Try clearing your filters or be the first developer to submit one."}
                </p>
                <div className="mt-5 flex items-center gap-3">
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="rounded-2xl bg-[var(--bg-muted)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:opacity-90"
                    >
                      Reset filters
                    </button>
                  )}
                  <Link
                    href="/submit"
                    className="rounded-2xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
                  >
                    Submit a Game
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
