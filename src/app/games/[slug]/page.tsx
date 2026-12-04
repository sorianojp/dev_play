"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowBigUp,
  Play,
  Maximize2,
  RotateCw,
  ExternalLink,
  Code2,
  MessageSquare,
  Send,
  Layers,
  Tag,
  UserPlus,
  UserCheck,
  Images,
  Pencil,
  Trash2,
  Download,
} from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";
import { GameShareBar } from "@/components/GameShareBar";

function formatUtcDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export default function GameDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const {
    getGameBySlug,
    getDeveloper,
    toggleUpvote,
    recordPlay,
    hasUpvoted,
    addComment,
    deleteGame,
    currentUser,
    openAuthModal,
    followedHandles,
    toggleFollowDev,
  } = usePlayForge();

  const game = getGameBySlug(params.slug);
  const [activeScreenshot, setActiveScreenshot] = useState(0);
  const [embedStarted, setEmbedStarted] = useState(false);
  const [viewMode, setViewMode] = useState<"embed" | "gallery">("embed");
  const [iframeKey, setIframeKey] = useState(0);
  const [commentBody, setCommentBody] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const iframeWrapRef = useRef<HTMLDivElement>(null);

  if (!game) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-[var(--text)]">
          Game not found
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          This game may have been removed or the URL is incorrect.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-[var(--bg-muted)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Showcase
        </Link>
      </div>
    );
  }

  const dev = getDeveloper(game.devHandle);
  const upvoted = hasUpvoted(game);
  const isOwner = currentUser?.handle === game.devHandle;
  const isFollowing = dev ? followedHandles.includes(dev.handle) : false;

  const handleDeleteGame = async () => {
    setDeleting(true);
    const res = await deleteGame(game.id);
    setDeleting(false);
    if (res.ok) {
      router.push(`/devs/${game.devHandle}`);
    }
  };
  const hasEmbed = Boolean(game.embedUrl);
  const showEmbedStage = hasEmbed && viewMode === "embed";
  const galleryImages =
    game.screenshots.length > 0 ? game.screenshots : [game.coverUrl];

  const handleFullscreen = () => {
    if (iframeWrapRef.current?.requestFullscreen) {
      iframeWrapRef.current.requestFullscreen();
    }
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    const ok = addComment(game.id, commentBody);
    if (ok) {
      setCommentBody("");
    }
  };

  return (
    <div className="mx-auto max-w-[82rem] px-5 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-muted)] transition hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Showcase
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          {isOwner && (
            <div className="flex items-center gap-2">
              <Link
                href={`/games/${game.slug}/edit`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--bg-muted)]"
              >
                <Pencil className="h-3.5 w-3.5 text-[var(--accent)]" />
                Edit Game
              </Link>
              {confirmDelete ? (
                <div className="flex items-center gap-1.5 rounded-full bg-[var(--danger-soft)] px-2.5 py-1">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDeleteGame}
                    className="rounded-full bg-[var(--danger)] px-2.5 py-0.5 text-xs font-semibold text-white"
                  >
                    {deleting ? "Deleting..." : "Confirm Delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-full px-2 py-0.5 text-xs font-semibold text-[var(--text)]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--danger-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--danger)] transition hover:opacity-85"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>
          )}

          {hasEmbed && (
            <div className="inline-flex rounded-2xl bg-[var(--bg-muted)] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode("embed")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 transition ${
                  viewMode === "embed"
                    ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Playable Demo
              </button>
              <button
                type="button"
                onClick={() => setViewMode("gallery")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 transition ${
                  viewMode === "gallery"
                    ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                <Images className="h-3.5 w-3.5" />
                Gallery ({galleryImages.length})
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Main Stage & Content */}
        <div className="space-y-6 lg:col-span-8">
          {/* Playable Embed OR Screenshot Gallery */}
          <div className="overflow-hidden rounded-3xl bg-[var(--bg-elevated)]">
            {showEmbedStage ? (
              <div ref={iframeWrapRef} className="relative bg-[#0b0f14]">
                <div className="relative aspect-video w-full">
                  {embedStarted ? (
                    <iframe
                      key={iframeKey}
                      src={game.embedUrl}
                      title={`${game.title} playable browser demo`}
                      className="h-full w-full border-0"
                      allow="autoplay; fullscreen; gamepad"
                      sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-forms"
                    />
                  ) : (
                    <div className="relative h-full w-full">
                      <img
                        src={game.coverUrl}
                        alt={game.title}
                        className="h-full w-full object-cover opacity-75"
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-[#0b0f14]/85 via-[#0b0f14]/45 to-[#0b0f14]/30 p-6 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setEmbedStarted(true);
                            recordPlay(game.id);
                          }}
                          className="inline-flex items-center gap-2.5 rounded-2xl bg-[var(--accent)] px-7 py-4 text-base font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:bg-[var(--accent-strong)]"
                        >
                          <Play className="h-5 w-5 fill-current" />
                          Run {game.title} in Browser
                        </button>
                        <p className="mt-3 text-xs font-medium text-white/80">
                          Interactive HTML5 / WebGL embed · Click to launch
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {embedStarted && (
                  <div className="flex items-center justify-between border-t border-white/10 bg-[#131922] px-5 py-2.5 text-xs text-slate-300">
                    <span className="truncate font-mono text-blue-400">
                      LIVE EMBED · {game.engine}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIframeKey((k) => k + 1)}
                        className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-slate-200 transition hover:bg-white/10"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        Reload
                      </button>
                      <button
                        type="button"
                        onClick={handleFullscreen}
                        className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-slate-200 transition hover:bg-white/10"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                        Fullscreen
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="aspect-video w-full overflow-hidden bg-[var(--bg-muted)]">
                  <img
                    src={galleryImages[activeScreenshot] ?? game.coverUrl}
                    alt={`${game.title} screenshot ${activeScreenshot + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
                {galleryImages.length > 1 && (
                  <div className="flex gap-2.5 overflow-x-auto border-t border-[var(--border)] p-4">
                    {galleryImages.map((src, idx) => (
                      <button
                        key={`${src}-${idx}`}
                        type="button"
                        onClick={() => setActiveScreenshot(idx)}
                        className={`relative h-14 w-24 shrink-0 overflow-hidden rounded-xl transition ${
                          idx === activeScreenshot
                            ? "ring-2 ring-[var(--accent)]"
                            : "opacity-60 hover:opacity-100"
                        }`}
                      >
                        <img
                          src={src}
                          alt={`Thumbnail ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Title & Description */}
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-7 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-semibold text-[var(--accent)]">
                {game.genre}
              </span>
              <span className="rounded-full bg-[var(--bg-muted)] px-3 py-1 font-semibold text-[var(--text-muted)]">
                {game.status}
              </span>
              <span className="font-mono text-[var(--text-subtle)]">
                {game.version}
              </span>
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[var(--text)]">
              {game.title}
            </h1>
            <p className="mt-1.5 text-base text-[var(--text-muted)]">
              {game.tagline}
            </p>

            <div className="mt-6 space-y-4 border-t border-[var(--border)] pt-6 text-sm leading-relaxed text-[var(--text-muted)]">
              {game.description.split("\n\n").map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            {game.tags.length > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-5">
                <Tag className="h-3.5 w-3.5 text-[var(--text-subtle)]" />
                {game.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--bg-muted)] px-3 py-1 font-mono text-xs text-[var(--text-muted)]"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-6 border-t border-[var(--border)] pt-5">
              <GameShareBar
                slug={game.slug}
                title={game.title}
                tagline={game.tagline}
              />
            </div>
          </div>

          {/* Comments Section */}
          <section
            id="comments"
            className="rounded-3xl bg-[var(--bg-elevated)] p-7 sm:p-8"
          >
            <h2 className="inline-flex items-center gap-2 text-lg font-extrabold text-[var(--text)]">
              <MessageSquare className="h-5 w-5 text-[var(--accent)]" />
              Community Feedback ({game.comments.length})
            </h2>

            <form onSubmit={handleCommentSubmit} className="mt-5">
              {currentUser ? (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder={`Share feedback, high scores, or bug notes as @${currentUser.handle}...`}
                    className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] p-4 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={!commentBody.trim()}
                      className="inline-flex items-center gap-1.5 rounded-2xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)] disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Post Comment
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-2xl bg-[var(--bg)] p-4">
                  <p className="text-sm text-[var(--text-muted)]">
                    Sign in to a developer account to leave feedback.
                  </p>
                  <button
                    type="button"
                    onClick={openAuthModal}
                    className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-strong)]"
                  >
                    Sign In
                  </button>
                </div>
              )}
            </form>

            <div className="mt-6 space-y-3.5">
              {game.comments.length === 0 ? (
                <p className="py-6 text-center text-sm text-[var(--text-subtle)]">
                  No comments yet. Be the first to share your thoughts!
                </p>
              ) : (
                game.comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="rounded-2xl bg-[var(--bg)] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/devs/${comment.authorHandle}`}
                        className="flex items-center gap-2.5 hover:underline"
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--accent)]">
                          {comment.authorName.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <span className="text-sm font-bold text-[var(--text)]">
                            {comment.authorName}
                          </span>
                          <span className="ml-1.5 font-mono text-xs text-[var(--text-subtle)]">
                            @{comment.authorHandle}
                          </span>
                        </div>
                      </Link>
                      <time className="text-xs text-[var(--text-subtle)]">
                        {formatUtcDate(comment.createdAt)}
                      </time>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      {comment.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          {/* Upvote & Actions Card */}
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-6">
            <button
              type="button"
              onClick={() => toggleUpvote(game.id)}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-base font-semibold transition active:scale-[0.98] ${
                upvoted
                  ? "bg-[var(--accent-soft)] text-[var(--accent)] ring-2 ring-[var(--accent)]"
                  : "bg-[var(--accent)] text-white hover:bg-[var(--accent-strong)]"
              }`}
            >
              <ArrowBigUp
                className={`h-5 w-5 ${upvoted ? "fill-current" : ""}`}
              />
              {upvoted ? "Upvoted" : "Upvote Game"} · {game.upvotes}
            </button>

            <div className="mt-3 grid grid-cols-1 gap-2">
              {game.downloadUrl && (
                <a
                  href={game.downloadUrl}
                  download
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--success-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--success)] transition hover:opacity-85"
                >
                  <Download className="h-4 w-4" />
                  <span className="truncate">
                    {game.downloadLabel || "Download Build"}
                  </span>
                </a>
              )}
              {game.storeUrl && (
                <a
                  href={game.storeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--bg-muted)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:opacity-85"
                >
                  <ExternalLink className="h-4 w-4 text-[var(--accent)]" />
                  Store / Download Page
                </a>
              )}
              {game.repoUrl && (
                <a
                  href={game.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--bg-muted)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:opacity-85"
                >
                  <Code2 className="h-4 w-4 text-[var(--accent)]" />
                  View Source / Devlog
                </a>
              )}
            </div>
          </div>

          {/* Developer Card */}
          {dev && (
            <div className="rounded-3xl bg-[var(--bg-elevated)] p-6">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-subtle)]">
                Created By
              </div>
              <div className="mt-3.5 flex items-center gap-3">
                <Link
                  href={`/devs/${dev.handle}`}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-base font-extrabold text-white"
                >
                  {dev.avatarInitials}
                </Link>
                <div className="min-w-0">
                  <Link
                    href={`/devs/${dev.handle}`}
                    className="block truncate font-bold text-[var(--text)] hover:text-[var(--accent)]"
                  >
                    {dev.name}
                  </Link>
                  <div className="font-mono text-xs text-[var(--text-subtle)]">
                    @{dev.handle} · {dev.followers} followers
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                {dev.tagline}
              </p>
              <div className="mt-4 flex gap-2">
                <Link
                  href={`/devs/${dev.handle}`}
                  className="flex-1 rounded-2xl bg-[var(--bg-muted)] py-2.5 text-center text-xs font-semibold text-[var(--text)] transition hover:opacity-85"
                >
                  View Profile
                </Link>
                {currentUser?.handle !== dev.handle && (
                  <button
                    type="button"
                    onClick={() => toggleFollowDev(dev.handle)}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-semibold transition ${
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
            </div>
          )}

          {/* Game Specs Card */}
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-6">
            <h3 className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-subtle)]">
              <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
              Build Details
            </h3>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--text-subtle)]">Engine / Tech</dt>
                <dd className="font-mono font-medium text-[var(--text)]">
                  {game.engine}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--text-subtle)]">Version</dt>
                <dd className="font-mono font-medium text-[var(--text)]">
                  {game.version}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--text-subtle)]">Status</dt>
                <dd className="font-medium text-[var(--text)]">{game.status}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--text-subtle)]">Browser Plays</dt>
                <dd className="font-mono font-medium text-[var(--text)]">
                  {(game.plays ?? 0).toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--text-subtle)]">Published</dt>
                <dd className="font-medium text-[var(--text)]">
                  {formatUtcDate(game.createdAt)}
                </dd>
              </div>
              <div className="border-t border-[var(--border)] pt-3">
                <dt className="mb-2 text-[var(--text-subtle)]">Platforms</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {game.platforms.map((p) => (
                    <span
                      key={p}
                      className="rounded-lg bg-[var(--bg-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--text-muted)]"
                    >
                      {p}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
