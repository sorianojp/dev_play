"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X, Check, UserPlus, LogIn, LogOut, RotateCcw } from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    storageMode,
    developers,
    games,
    currentUser,
    signInAs,
    loginWithEmail,
    signUp,
    signOut,
    resetDemoData,
  } = usePlayForge();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<"signin" | "register">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [handle, setHandle] = useState("");
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [showChangePw, setShowChangePw] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (authModalOpen && !dialog.open) {
      setError(null);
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

  const resetFields = () => {
    setEmail("");
    setPassword("");
    setHandle("");
    setName("");
    setTagline("");
    setLocation("");
    setBio("");
    setError(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await loginWithEmail(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Invalid email or password.");
      return;
    }
    resetFields();
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !handle.trim()) {
      setError("Display name and handle are required.");
      return;
    }
    setSubmitting(true);
    const res = await signUp({
      email: storageMode === "mysql" ? email : undefined,
      password: storageMode === "mysql" ? password : undefined,
      handle,
      name,
      tagline,
      bio,
      location,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Could not create account.");
      return;
    }
    resetFields();
  };

  const inputClass =
    "w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none";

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
          <h2
            id="auth-modal-title"
            className="text-lg font-extrabold text-[var(--text)]"
          >
            {storageMode === "mysql" && currentUser
              ? "Your Account"
              : "Developer Account"}
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {storageMode === "mysql"
              ? "Sign in or create your DevPlay creator account."
              : "Local demo auth — switch creators or register a new profile."}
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

      {/* Signed-in view in MySQL mode */}
      {storageMode === "mysql" && currentUser ? (
        <div className="space-y-5 p-6">
          <div className="flex items-center gap-3.5 rounded-2xl bg-[var(--bg)] p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-base font-extrabold text-white">
              {currentUser.avatarInitials}
            </span>
            <div className="min-w-0">
              <div className="truncate font-bold text-[var(--text)]">
                {currentUser.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-subtle)]">
                @{currentUser.handle} · {currentUser.location}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href={`/devs/${currentUser.handle}`}
              onClick={closeAuthModal}
              className="flex-1 rounded-2xl bg-[var(--accent)] py-2.5 text-center text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
            >
              View My Profile
            </Link>
            <button
              type="button"
              onClick={() => {
                setShowChangePw((v) => !v);
                setPwMsg(null);
              }}
              className="rounded-2xl bg-[var(--bg-muted)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:opacity-85"
            >
              Password
            </button>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                closeAuthModal();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[var(--danger-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--danger)] transition hover:opacity-85"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>

          {showChangePw && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setPwMsg(null);
                setSubmitting(true);
                try {
                  const res = await fetch("/api/auth/password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ currentPassword, newPassword }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setPwMsg({
                      ok: false,
                      text: data.error ?? "Failed to update password.",
                    });
                  } else {
                    setCurrentPassword("");
                    setNewPassword("");
                    setPwMsg({ ok: true, text: "Password updated!" });
                  }
                } catch {
                  setPwMsg({ ok: false, text: "Network error." });
                } finally {
                  setSubmitting(false);
                }
              }}
              className="space-y-3 border-t border-[var(--border)] pt-4"
            >
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-subtle)]">
                Change Password
              </div>
              {pwMsg && (
                <div
                  className={`rounded-2xl px-3.5 py-2 text-xs font-semibold ${
                    pwMsg.ok
                      ? "bg-[var(--success-soft)] text-[var(--success)]"
                      : "bg-[var(--danger-soft)] text-[var(--danger)]"
                  }`}
                >
                  {pwMsg.text}
                </div>
              )}
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className={inputClass}
              />
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (8+ characters)"
                className={inputClass}
              />
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-2xl bg-[var(--accent)] py-2.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-strong)] disabled:opacity-50"
              >
                {submitting ? "Updating..." : "Update Password"}
              </button>
            </form>
          )}
        </div>
      ) : (
        <>
          <div className="px-6 pt-4">
            <div className="inline-flex rounded-2xl bg-[var(--bg-muted)] p-1">
              <button
                type="button"
                onClick={() => {
                  setTab("signin");
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === "signin"
                    ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                <LogIn className="h-3.5 w-3.5" />
                {storageMode === "mysql"
                  ? "Sign In"
                  : `Switch Account (${developers.length})`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("register");
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === "register"
                    ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Create Account
              </button>
            </div>
          </div>

          <div className="p-6">
            {tab === "signin" ? (
              storageMode === "mysql" ? (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  {error && (
                    <div className="rounded-2xl bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-medium text-[var(--danger)]">
                      {error}
                    </div>
                  )}
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className={inputClass}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-2xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)] disabled:opacity-50"
                  >
                    {submitting ? "Signing in..." : "Sign In"}
                  </button>
                </form>
              ) : (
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
              )
            ) : (
              <form onSubmit={handleCreateSubmit} className="space-y-3.5">
                {error && (
                  <div className="rounded-2xl bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-medium text-[var(--danger)]">
                    {error}
                  </div>
                )}

                {storageMode === "mysql" && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                        Password (8+ chars) *
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className={inputClass}
                      />
                    </div>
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
                      className={inputClass}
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
                      className={`${inputClass} font-mono`}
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
                    className={inputClass}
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
                    className={inputClass}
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
                    className={inputClass}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-2xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)] disabled:opacity-50"
                >
                  {submitting
                    ? "Creating account..."
                    : "Create Account & Sign In"}
                </button>
              </form>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
