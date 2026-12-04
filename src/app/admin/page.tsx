"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Shield,
  Star,
  Trash2,
  LogOut,
  Plus,
  Gamepad2,
  Users,
  ArrowBigUp,
  Play,
  Flame,
} from "lucide-react";
import { Developer, Game, GameJam } from "@/types/playforge";

interface AdminOverview {
  stats: {
    developers: number;
    games: number;
    jams: number;
    upvotes: number;
    plays: number;
    comments: number;
  };
  games: Game[];
  developers: Developer[];
  jams: GameJam[];
}

export default function AdminPage() {
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);

  // New Jam form state
  const [jamTitle, setJamTitle] = useState("");
  const [jamTheme, setJamTheme] = useState("");
  const [jamDesc, setJamDesc] = useState("");
  const [jamStarts, setJamStarts] = useState("");
  const [jamEnds, setJamEnds] = useState("");
  const [jamStatus, setJamStatus] = useState<"Active" | "Upcoming" | "Ended">("Active");
  const [jamMsg, setJamMsg] = useState<string | null>(null);

  const loadOverview = async () => {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      setOverview(await res.json());
    }
  };

  useEffect(() => {
    fetch("/api/admin/session")
      .then((r) => r.json())
      .then(async (data) => {
        setConfigured(Boolean(data.configured));
        setAuthenticated(Boolean(data.authenticated));
        if (data.authenticated) {
          await loadOverview();
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetch("/api/admin/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Invalid passcode.");
      return;
    }
    setSecret("");
    setAuthenticated(true);
    await loadOverview();
  };

  const handleLogout = async () => {
    await fetch("/api/admin/session", { method: "DELETE" });
    setAuthenticated(false);
    setOverview(null);
  };

  const toggleFeatured = async (game: Game) => {
    await fetch(`/api/admin/games/${encodeURIComponent(game.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ featured: !game.featured }),
    });
    await loadOverview();
  };

  const removeGame = async (game: Game) => {
    if (!window.confirm(`Permanently delete "${game.title}"?`)) return;
    await fetch(`/api/admin/games/${encodeURIComponent(game.id)}`, {
      method: "DELETE",
    });
    await loadOverview();
  };

  const createJam = async (e: React.FormEvent) => {
    e.preventDefault();
    setJamMsg(null);
    const res = await fetch("/api/admin/jams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: jamTitle,
        theme: jamTheme,
        description: jamDesc,
        startsAt: jamStarts,
        endsAt: jamEnds,
        status: jamStatus,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setJamMsg(data.error ?? "Failed to save jam.");
      return;
    }
    setJamTitle("");
    setJamTheme("");
    setJamDesc("");
    setJamMsg("Jam saved!");
    await loadOverview();
  };

  const deleteJam = async (slug: string) => {
    if (!window.confirm(`Delete jam "${slug}"?`)) return;
    await fetch(`/api/admin/jams/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    await loadOverview();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-24 text-center text-sm text-[var(--text-muted)]">
        Checking admin session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="mx-auto max-w-md px-5 py-20">
        <div className="rounded-3xl bg-[var(--bg-elevated)] p-7 sm:p-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Shield className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-[var(--text)]">
                DevPlay Admin
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Moderation, Spotlight &amp; Game Jams
              </p>
            </div>
          </div>

          {!configured ? (
            <p className="mt-5 rounded-2xl bg-[var(--warning-soft)] p-4 text-xs text-[var(--warning)]">
              <code>ADMIN_SECRET</code> is not set in <code>.env</code> yet.
            </p>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              {error && (
                <div className="rounded-2xl bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--danger)]">
                  {error}
                </div>
              )}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Admin Passcode
                </label>
                <input
                  type="password"
                  required
                  value={secret}
                  onChange={(e) => setSecret(e.target.value)}
                  placeholder="Enter ADMIN_SECRET"
                  className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-2xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
              >
                Unlock Admin Dashboard
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none";

  return (
    <div className="mx-auto max-w-[82rem] space-y-10 px-5 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            <Shield className="h-3.5 w-3.5" />
            Admin Dashboard
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-[var(--text)]">
            Moderation &amp; Jams
          </h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:bg-[var(--bg-muted)]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Lock Admin
        </button>
      </div>

      {/* Stats */}
      {overview && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-subtle)]">
              <Gamepad2 className="h-4 w-4 text-[var(--accent)]" /> Games
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[var(--text)]">
              {overview.stats.games}
            </div>
          </div>
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-subtle)]">
              <Users className="h-4 w-4 text-[var(--accent)]" /> Developers
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[var(--text)]">
              {overview.stats.developers}
            </div>
          </div>
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-subtle)]">
              <Play className="h-4 w-4 text-[var(--accent)]" /> Browser Plays
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[var(--text)]">
              {overview.stats.plays}
            </div>
          </div>
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-subtle)]">
              <ArrowBigUp className="h-4 w-4 text-[var(--accent)]" /> Upvotes
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[var(--text)]">
              {overview.stats.upvotes}
            </div>
          </div>
        </div>
      )}

      {/* Games Moderation */}
      <section className="rounded-3xl bg-[var(--bg-elevated)] p-6 sm:p-7">
        <h2 className="text-lg font-extrabold text-[var(--text)]">
          Games ({overview?.games.length ?? 0})
        </h2>
        <div className="mt-4 space-y-2.5">
          {overview?.games.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No games yet.</p>
          ) : (
            overview?.games.map((game) => (
              <div
                key={game.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--bg)] p-4"
              >
                <div className="min-w-0">
                  <Link
                    href={`/games/${game.slug}`}
                    className="font-bold text-[var(--text)] hover:text-[var(--accent)]"
                  >
                    {game.title}
                  </Link>
                  <div className="text-xs text-[var(--text-muted)]">
                    @{game.devHandle} · {game.genre} · ▲ {game.upvotes} ·{" "}
                    {game.plays ?? 0} plays
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFeatured(game)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      game.featured
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Star className={`h-3.5 w-3.5 ${game.featured ? "fill-current" : ""}`} />
                    {game.featured ? "Featured" : "Feature"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeGame(game)}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--danger-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--danger)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Game Jams Manager */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={createJam}
          className="space-y-4 rounded-3xl bg-[var(--bg-elevated)] p-6 sm:p-7 lg:col-span-5"
        >
          <h2 className="inline-flex items-center gap-2 text-lg font-extrabold text-[var(--text)]">
            <Flame className="h-5 w-5 text-[var(--accent)]" />
            Create Game Jam
          </h2>
          {jamMsg && (
            <p className="rounded-xl bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent)]">
              {jamMsg}
            </p>
          )}
          <input
            required
            value={jamTitle}
            onChange={(e) => setJamTitle(e.target.value)}
            placeholder="Jam Title (e.g. Campus Indie Jam 2026)"
            className={inputClass}
          />
          <input
            value={jamTheme}
            onChange={(e) => setJamTheme(e.target.value)}
            placeholder="Theme (e.g. One Button, Time Loop)"
            className={inputClass}
          />
          <textarea
            required
            rows={3}
            value={jamDesc}
            onChange={(e) => setJamDesc(e.target.value)}
            placeholder="Rules, prizes, and submission guidelines..."
            className={inputClass}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={jamStarts}
              onChange={(e) => setJamStarts(e.target.value)}
              className={inputClass}
            />
            <input
              type="date"
              value={jamEnds}
              onChange={(e) => setJamEnds(e.target.value)}
              className={inputClass}
            />
          </div>
          <select
            value={jamStatus}
            onChange={(e) =>
              setJamStatus(e.target.value as "Active" | "Upcoming" | "Ended")
            }
            className={inputClass}
          >
            <option value="Active">Active</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Ended">Ended</option>
          </select>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-2xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-strong)]"
          >
            <Plus className="h-4 w-4" />
            Publish Jam
          </button>
        </form>

        <div className="rounded-3xl bg-[var(--bg-elevated)] p-6 sm:p-7 lg:col-span-7">
          <h2 className="text-lg font-extrabold text-[var(--text)]">
            Active &amp; Past Jams ({overview?.jams.length ?? 0})
          </h2>
          <div className="mt-4 space-y-3">
            {overview?.jams.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">
                No jams created yet.
              </p>
            ) : (
              overview?.jams.map((jam) => (
                <div
                  key={jam.slug}
                  className="flex items-start justify-between gap-3 rounded-2xl bg-[var(--bg)] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--text)]">
                        {jam.title}
                      </span>
                      <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                        {jam.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Theme: {jam.theme} · {jam.startsAt} → {jam.endsAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteJam(jam.slug)}
                    className="rounded-full bg-[var(--danger-soft)] px-3 py-1 text-xs font-semibold text-[var(--danger)]"
                  >
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
