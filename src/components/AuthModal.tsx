"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Check, UserPlus, LogOut, RotateCcw } from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    developers,
    games,
    currentUser,
    signInAs,
    signUp,
    signOut,
    resetDemoData,
  } = usePlayForge();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<"switch" | "create">("switch");
  const [handle, setHandle] = useState("");
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (authModalOpen && !dialog.open) {
      dialog.showModal();
    } else if (!authModalOpen && dialog.open) {
      dialog.close();
    }
  }, [authModalOpen]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      closeAuthModal();
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !handle.trim()) {
      setError("Display name and handle are required.");
      return;
    }
    const res = signUp({
      handle,
      name,
      tagline,
      bio,
      location,
    });
    if (!res.ok) {
      setError(res.error ?? "Could not create account.");
      return;
    }
    setHandle("");
    setName("");
    setTagline("");
    setLocation("");
    setBio("");
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={closeAuthModal}
      onClick={handleBackdropClick}
      aria-labelledby="auth-modal-title"
      className="m-auto w-full max-w-lg rounded-3xl bg-[var(--bg-elevated)] p-0 text-[var(--text)] shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-5">
        <div>
          <h2 id="auth-modal-title" className="text-lg font-extrabold text-[var(--text)]">
            Developer Account
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Local demo auth — switch creators or register a new profile.
          </p>
        </div>
        <button
          type="button"
          onClick={closeAuthModal}
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--text-muted)] transition hover:text-[var(--text)]"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-6 pt-4">
        <div className="inline-flex rounded-2xl bg-[var(--bg-muted)] p-1">
          <button
            type="button"
            onClick={() => setTab("switch")}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === "switch"
                ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            Switch Account ({developers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("create")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === "create"
                ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            New Developer
          </button>
        </div>
      </div>

      <div className="p-6">
        {tab === "switch" ? (
          <div className="space-y-2.5">
            {developers.map((dev) => {
              const isCurrent = currentUser?.handle === dev.handle;
              const devGameCount = games.filter(
                (g) => g.devHandle === dev.handle
              ).length;
              return (
                <button
                  key={dev.handle}
                  type="button"
                  onClick={() => signInAs(dev.handle)}
                  className={`flex w-full items-center justify-between gap-3 rounded-2xl p-3.5 text-left transition ${
                    isCurrent
                      ? "bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]"
                      : "bg-[var(--bg)] hover:bg-[var(--bg-muted)]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-sm font-bold text-white">
                      {dev.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-bold text-[var(--text)]">
                          {dev.name}
                        </span>
                        <span className="font-mono text-xs text-[var(--text-subtle)]">
                          @{dev.handle}
                        </span>
                      </div>
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        {dev.tagline} · {devGameCount}{" "}
                        {devGameCount === 1 ? "game" : "games"}
                      </p>
                    </div>
                  </div>
                  {isCurrent && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      <Check className="h-3 w-3" />
                      Active
                    </span>
                  )}
                </button>
              );
            })}

            <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    closeAuthModal();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--danger)] transition hover:bg-[var(--danger-soft)]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              ) : (
                <span className="text-xs text-[var(--text-subtle)]">
                  Browsing as guest
                </span>
              )}

              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  closeAuthModal();
                }}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] transition hover:bg-[var(--bg-muted)] hover:text-[var(--text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset demo data
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateSubmit} className="space-y-4">
            {error && (
              <div className="rounded-2xl bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-medium text-[var(--danger)]">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                  Display Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                  Handle *
                </label>
                <input
                  type="text"
                  required
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="pixel_alex"
                  className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 font-mono text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                One-line Tagline
              </label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Solo Godot dev building weird retro shooters"
                className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Location
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Manila, PH"
                className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Short Bio
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell players what kind of games you love making..."
                className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
            >
              Create Profile &amp; Sign In
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
