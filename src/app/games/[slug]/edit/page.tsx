"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Upload,
  Play,
  ArrowLeft,
  Check,
  Save,
  Trash2,
  FileArchive,
} from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";
import {
  ALL_GENRES,
  ALL_PLATFORMS,
  ALL_STATUSES,
  Genre,
  Platform,
  ReleaseStatus,
} from "@/types/playforge";

const PRESET_COVERS = [
  { label: "Neon Synthwave", url: "/covers/neon-drift.svg" },
  { label: "Mystic Forest", url: "/covers/hollow-lantern.svg" },
  { label: "Orbital Sci-Fi", url: "/covers/starlight-salvage.svg" },
  { label: "Cozy Cottage", url: "/covers/moss-and-kettle.svg" },
  { label: "Laser Puzzle", url: "/covers/chrono-circuit.svg" },
  { label: "Dark Fantasy", url: "/covers/ashen-crown.svg" },
];

export default function EditGamePage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const { getGameBySlug, currentUser, hydrated, updateGame, deleteGame } =
    usePlayForge();

  const game = getGameBySlug(params.slug);

  const [initialized, setInitialized] = useState(false);
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState<Genre>("Arcade");
  const [status, setStatus] = useState<ReleaseStatus>("Playable Demo");
  const [platforms, setPlatforms] = useState<Platform[]>(["Web"]);
  const [engine, setEngine] = useState("");
  const [version, setVersion] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [coverUrl, setCoverUrl] = useState(PRESET_COVERS[0].url);
  const [embedUrl, setEmbedUrl] = useState("");
  const [storeUrl, setStoreUrl] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploadingBuild, setUploadingBuild] = useState(false);
  const [buildProgress, setBuildProgress] = useState<number | null>(null);
  const [buildNotice, setBuildNotice] = useState<string | null>(null);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (game && !initialized) {
      setTitle(game.title);
      setTagline(game.tagline);
      setDescription(game.description);
      setGenre(game.genre);
      setStatus(game.status);
      setPlatforms(game.platforms);
      setEngine(game.engine);
      setVersion(game.version);
      setTagsInput(game.tags.join(", "));
      setCoverUrl(game.coverUrl);
      setEmbedUrl(game.embedUrl ?? "");
      setStoreUrl(game.storeUrl ?? "");
      setRepoUrl(game.repoUrl ?? "");
      setInitialized(true);
    }
  }, [game, initialized]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-[82rem] px-5 py-24 text-center text-sm text-[var(--text-muted)]">
        Loading game...
      </div>
    );
  }

  if (!game) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-[var(--text)]">
          Game not found
        </h1>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Showcase
        </Link>
      </div>
    );
  }

  const isOwner = currentUser?.handle === game.devHandle;
  if (!isOwner) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <h1 className="text-2xl font-extrabold text-[var(--text)]">
          Permission required
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          Only @{game.devHandle} can edit or delete this game.
        </p>
        <Link
          href={`/games/${game.slug}`}
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to {game.title}
        </Link>
      </div>
    );
  }

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload/image", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Upload failed.");
      setCoverUrl(String(data.url));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload image.");
    } finally {
      e.target.value = "";
    }
  };

  const handleBuildUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024 * 1024) {
      setBuildError("ZIP archive must be 1GB or smaller.");
      e.target.value = "";
      return;
    }

    setError(null);
    setBuildError(null);
    setBuildNotice(null);
    setUploadingBuild(true);
    setBuildProgress(0);

    try {
      const data = await new Promise<{
        embedUrl: string;
        filesExtracted: number;
        storage?: string;
        error?: string;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/upload/build");
        xhr.setRequestHeader("Content-Type", "application/zip");
        xhr.setRequestHeader("X-File-Name", encodeURIComponent(file.name));
        xhr.upload.onprogress = (ev) => {
          if (ev.lengthComputable) {
            setBuildProgress(Math.round((ev.loaded / ev.total) * 100));
          }
        };
        xhr.onload = () => {
          try {
            const parsed = JSON.parse(xhr.responseText || "{}");
            if (xhr.status >= 200 && xhr.status < 300) {
              resolve(parsed);
            } else {
              reject(new Error(parsed.error ?? `Upload failed (HTTP ${xhr.status}).`));
            }
          } catch {
            reject(new Error(`Upload failed (HTTP ${xhr.status}).`));
          }
        };
        xhr.onerror = () => reject(new Error("Network error during upload."));
        xhr.send(file);
      });

      setEmbedUrl(String(data.embedUrl));
      if (!platforms.includes("Web")) {
        setPlatforms((prev) => ["Web", ...prev]);
      }
      setBuildNotice(
        `Unpacked ${data.filesExtracted} files — click Save Changes to publish!`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not upload HTML5 build.";
      setBuildError(msg);
      setError(msg);
    } finally {
      setUploadingBuild(false);
      setBuildProgress(null);
      e.target.value = "";
    }
  };

  const parsedTags = tagsInput
    .split(",")
    .map((t) => t.trim().toLowerCase().replace(/^#/, ""))
    .filter(Boolean)
    .slice(0, 8);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim() || !tagline.trim() || !description.trim()) {
      setError("Please fill in the title, tagline, and description.");
      return;
    }
    if (platforms.length === 0) {
      setError("Select at least one platform.");
      return;
    }

    setSaving(true);
    const res = await updateGame(game.id, {
      title,
      tagline,
      description,
      genre,
      status,
      platforms,
      engine,
      version,
      tags: parsedTags,
      coverUrl,
      screenshots: [coverUrl],
      embedUrl: embedUrl.trim() || undefined,
      storeUrl: storeUrl.trim() || undefined,
      repoUrl: repoUrl.trim() || undefined,
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? "Failed to save changes.");
      return;
    }
    router.push(`/games/${game.slug}`);
  };

  const handleDelete = async () => {
    setDeleting(true);
    const res = await deleteGame(game.id);
    setDeleting(false);
    if (!res.ok) {
      setError(res.error ?? "Failed to delete game.");
      return;
    }
    router.push(`/devs/${game.devHandle}`);
  };

  const fieldClass =
    "w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none";

  return (
    <div className="mx-auto max-w-[82rem] px-5 py-8 sm:px-6 lg:px-8">
      <Link
        href={`/games/${game.slug}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-muted)] transition hover:text-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to {game.title}
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            Edit Game
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
            {game.title}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Update build version, description, cover art, or playable links.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {confirmDelete ? (
            <div className="flex items-center gap-2 rounded-full bg-[var(--danger-soft)] px-3 py-1.5">
              <span className="text-xs font-semibold text-[var(--danger)]">
                Delete permanently?
              </span>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="rounded-full bg-[var(--danger)] px-3 py-1 text-xs font-semibold text-white"
              >
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="rounded-full bg-[var(--bg-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--danger-soft)] px-4 py-2 text-xs font-semibold text-[var(--danger)] transition hover:opacity-85"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Game
            </button>
          )}
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 rounded-3xl bg-[var(--bg-elevated)] p-7 sm:p-8 lg:col-span-8">
          {error && (
            <div className="rounded-2xl bg-[var(--danger-soft)] px-4 py-3 text-sm font-medium text-[var(--danger)]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Game Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={fieldClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Short Tagline *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className={fieldClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Description &amp; Controls *
              </label>
              <textarea
                rows={5}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={fieldClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Genre
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value as Genre)}
                className={fieldClass}
              >
                {ALL_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Release Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ReleaseStatus)}
                className={fieldClass}
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Engine / Stack
              </label>
              <input
                type="text"
                value={engine}
                onChange={(e) => setEngine(e.target.value)}
                className={fieldClass}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Build Version
              </label>
              <input
                type="text"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                className={`${fieldClass} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Platforms *
            </label>
            <div className="flex flex-wrap gap-2">
              {ALL_PLATFORMS.map((p) => {
                const active = platforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--bg-muted)] text-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className={fieldClass}
            />
          </div>

          <div className="space-y-4 border-t border-[var(--border)] pt-6">
            <h2 className="inline-flex items-center gap-2 text-sm font-extrabold text-[var(--text)]">
              <Play className="h-4 w-4 text-[var(--accent)]" />
              Playable Embed &amp; Links
            </h2>

            <div className="rounded-2xl bg-[var(--bg)] p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="text-xs font-bold text-[var(--text)]">
                    Upload HTML5 / WebGL Build (.zip)
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Max 1GB · Unpacked to DigitalOcean Spaces · Must contain an{" "}
                    <code className="font-mono">index.html</code> (Web/HTML5 export).
                  </p>
                </div>
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent)] transition hover:opacity-85">
                  <FileArchive className="h-4 w-4" />
                  {uploadingBuild
                    ? buildProgress !== null && buildProgress < 100
                      ? `Uploading ${buildProgress}%...`
                      : "Unpacking to Spaces..."
                    : "Upload .zip Build"}
                  <input
                    type="file"
                    accept=".zip,application/zip"
                    disabled={uploadingBuild}
                    onChange={handleBuildUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {uploadingBuild && buildProgress !== null && (
                <div className="mt-3">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                      style={{ width: `${buildProgress}%` }}
                    />
                  </div>
                </div>
              )}
              {buildNotice && (
                <p className="mt-2.5 text-xs font-semibold text-[var(--success)]">
                  ✓ {buildNotice}
                </p>
              )}
              {buildError && (
                <p className="mt-2.5 rounded-xl bg-[var(--danger-soft)] px-3 py-2 text-xs font-semibold text-[var(--danger)]">
                  ✕ {buildError}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Playable In-Browser Embed URL
              </label>
              <input
                type="text"
                value={embedUrl}
                onChange={(e) => setEmbedUrl(e.target.value)}
                placeholder="https://itch.io/embed-upload/... or /play/neon-drift"
                className={`${fieldClass} font-mono`}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Store / Download URL
                </label>
                <input
                  type="url"
                  value={storeUrl}
                  onChange={(e) => setStoreUrl(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  GitHub / Devlog URL
                </label>
                <input
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-6">
            <h2 className="text-base font-extrabold text-[var(--text)]">
              Cover Artwork
            </h2>
            <div className="mt-4 overflow-hidden rounded-2xl bg-[var(--bg)]">
              <div className="aspect-video w-full overflow-hidden">
                <img
                  src={coverUrl}
                  alt="Cover preview"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-4">
                <div className="truncate font-bold text-[var(--text)]">
                  {title.trim() || "Your Game Title"}
                </div>
                <div className="mt-0.5 line-clamp-1 text-xs text-[var(--text-muted)]">
                  {tagline.trim() || "Tagline preview"}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[var(--bg-muted)] px-3 py-2.5 text-xs font-semibold text-[var(--text)] transition hover:opacity-85">
                <Upload className="h-4 w-4 text-[var(--accent)]" />
                Upload New Cover Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="mt-3">
              <input
                type="text"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2 font-mono text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="mt-3.5 grid grid-cols-3 gap-2">
              {PRESET_COVERS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setCoverUrl(preset.url)}
                  className={`overflow-hidden rounded-xl transition ${
                    coverUrl === preset.url
                      ? "ring-2 ring-[var(--accent)]"
                      : "opacity-70 hover:opacity-100"
                  }`}
                  title={preset.label}
                >
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="aspect-video w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] py-4 text-base font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[var(--accent-strong)] disabled:opacity-50"
          >
            <Save className="h-5 w-5" />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
