"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Upload,
  Play,
  ArrowLeft,
  Check,
  Rocket,
  FileArchive,
  Images,
  X,
  Download,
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

async function uploadImageFile(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/upload/image", { method: "POST", body: fd });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "Image upload failed.");
  }
  return String(data.url);
}

export default function SubmitGamePage() {
  const router = useRouter();
  const { currentUser, jams, openAuthModal, submitGame } = usePlayForge();

  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState<Genre>("Arcade");
  const [status, setStatus] = useState<ReleaseStatus>("Playable Demo");
  const [platforms, setPlatforms] = useState<Platform[]>(["Web", "Windows"]);
  const [engine, setEngine] = useState("Godot 4.4");
  const [version, setVersion] = useState("v0.1.0");
  const [tagsInput, setTagsInput] = useState("indie, prototype, html5");
  const [coverUrl, setCoverUrl] = useState(PRESET_COVERS[0].url);
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [embedUrl, setEmbedUrl] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [downloadLabel, setDownloadLabel] = useState("");
  const [jamSlug, setJamSlug] = useState("");
  const [storeUrl, setStoreUrl] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingShots, setUploadingShots] = useState(false);
  const [uploadingBuild, setUploadingBuild] = useState(false);
  const [uploadingDownload, setUploadingDownload] = useState(false);
  const [buildProgress, setBuildProgress] = useState<number | null>(null);
  const [buildNotice, setBuildNotice] = useState<string | null>(null);
  const [buildError, setBuildError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const togglePlatform = (p: Platform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingCover(true);
    try {
      const url = await uploadImageFile(file);
      setCoverUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload cover.");
    } finally {
      setUploadingCover(false);
      e.target.value = "";
    }
  };

  const handleScreenshotsUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files ?? []).slice(
      0,
      Math.max(0, 5 - screenshots.length)
    );
    if (files.length === 0) return;
    setError(null);
    setUploadingShots(true);
    try {
      const uploaded: string[] = [];
      for (const f of files) {
        uploaded.push(await uploadImageFile(f));
      }
      setScreenshots((prev) => [...prev, ...uploaded].slice(0, 5));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload screenshots."
      );
    } finally {
      setUploadingShots(false);
      e.target.value = "";
    }
  };

  const handleBuildUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024 * 1024) {
      setError("ZIP archive must be 1GB or smaller.");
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
        `Unpacked ${data.filesExtracted} files — ready to play in browser!`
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

  const handleDownloadUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingDownload(true);
    try {
      const res = await fetch("/api/upload/download", {
        method: "POST",
        headers: {
          "Content-Type": "application/octet-stream",
          "X-File-Name": encodeURIComponent(file.name),
        },
        body: file,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Download upload failed.");
      setDownloadUrl(String(data.downloadUrl));
      setDownloadLabel(String(data.downloadLabel));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload downloadable file."
      );
    } finally {
      setUploadingDownload(false);
      e.target.value = "";
    }
  };

  const parsedTags = tagsInput
    .split(",")
    .map((t) => t.trim().toLowerCase().replace(/^#/, ""))
    .filter(Boolean)
    .slice(0, 8);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!currentUser) {
      openAuthModal();
      return;
    }
    if (!title.trim() || !tagline.trim() || !description.trim()) {
      setError("Please fill in the title, tagline, and description.");
      return;
    }
    if (platforms.length === 0) {
      setError("Select at least one platform.");
      return;
    }

    const allShots = [coverUrl, ...screenshots.filter((s) => s !== coverUrl)];

    const created = submitGame({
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
      screenshots: allShots,
      embedUrl: embedUrl.trim() || undefined,
      downloadUrl: downloadUrl.trim() || undefined,
      downloadLabel: downloadLabel.trim() || undefined,
      jamSlug: jamSlug.trim() || undefined,
      storeUrl: storeUrl.trim() || undefined,
      repoUrl: repoUrl.trim() || undefined,
    });

    if (created) {
      router.push(`/games/${created.slug}`);
    }
  };

  const fieldClass =
    "w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--accent)] focus:outline-none";

  return (
    <div className="mx-auto max-w-[82rem] px-5 py-8 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text-muted)] transition hover:text-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Showcase
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            Creator Showcase
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">
            Submit Your Game
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Share your playable demo, jam entry, or full release with the
            DevPlay community.
          </p>
        </div>

        {currentUser ? (
          <div className="flex items-center gap-2 rounded-full bg-[var(--bg-elevated)] px-4 py-2 text-xs text-[var(--text-muted)]">
            <span>Publishing as</span>
            <strong className="font-mono text-[var(--accent)]">
              @{currentUser.handle}
            </strong>
          </div>
        ) : (
          <button
            type="button"
            onClick={openAuthModal}
            className="rounded-full bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent)]"
          >
            Sign in to publish
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        {/* Left: Form fields */}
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
                placeholder="e.g. Echoes of Solaris"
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
                placeholder="One punchy sentence that hooks players..."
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
                placeholder="Tell players about the gameplay loop, art direction, controls, and what feedback you're looking for..."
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
                placeholder="Godot 4, Unity, Phaser, Custom..."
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
                placeholder="v0.1.0"
                className={`${fieldClass} font-mono`}
              />
            </div>
          </div>

          {/* Platforms */}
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

          {/* Tags */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="pixel-art, roguelike, co-op, synthwave"
              className={fieldClass}
            />
            {parsedTags.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {parsedTags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-[var(--bg-muted)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Playable HTML5 ZIP Upload & Embed Links */}
          <div className="space-y-4 border-t border-[var(--border)] pt-6">
            <h2 className="inline-flex items-center gap-2 text-sm font-extrabold text-[var(--text)]">
              <Play className="h-4 w-4 text-[var(--accent)]" />
              Playable Browser Build &amp; Links
            </h2>

            <div className="rounded-2xl bg-[var(--bg)] p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="text-xs font-bold text-[var(--text)]">
                    Upload HTML5 / WebGL Build (.zip)
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    Max 1GB · Include an <code className="font-mono">index.html</code> (Godot, Unity WebGL, Phaser, or Canvas export).
                  </p>
                </div>
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent)] transition hover:opacity-85">
                  <FileArchive className="h-4 w-4" />
                  {uploadingBuild
                    ? buildProgress !== null && buildProgress < 100
                      ? `Uploading ${buildProgress}%...`
                      : "Unpacking build..."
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
                  <p className="mt-1.5 text-[11px] text-[var(--text-subtle)]">
                    {buildProgress < 100
                      ? `Uploading archive (${buildProgress}%)...`
                      : "Upload complete — extracting and preparing your build..."}
                  </p>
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
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Or Paste Playable Embed URL
                </label>
                <button
                  type="button"
                  onClick={() => setEmbedUrl("/play/neon-drift")}
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  Use built-in demo embed
                </button>
              </div>
              <input
                type="text"
                value={embedUrl}
                onChange={(e) => setEmbedUrl(e.target.value)}
                placeholder="https://itch.io/embed-upload/... or uploaded build path"
                className={`${fieldClass} font-mono`}
              />
            </div>

            <div className="rounded-2xl bg-[var(--bg)] p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <div className="text-xs font-bold text-[var(--text)]">
                    Direct Downloadable Build (Optional · .apk, .exe, .dmg, .zip)
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                    For Android, Windows, macOS, or Linux builds up to 1GB.
                  </p>
                </div>
                <label className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--bg-muted)] px-4 py-2 text-xs font-semibold text-[var(--text)] transition hover:opacity-85">
                  <Download className="h-4 w-4 text-[var(--accent)]" />
                  {uploadingDownload ? "Uploading..." : "Upload Downloadable"}
                  <input
                    type="file"
                    accept=".apk,.zip,.exe,.dmg,.AppImage,.msi,.gz,.7z"
                    disabled={uploadingDownload}
                    onChange={handleDownloadUpload}
                    className="hidden"
                  />
                </label>
              </div>
              {downloadUrl && (
                <p className="mt-2.5 text-xs font-semibold text-[var(--success)]">
                  ✓ Attached: {downloadLabel || downloadUrl}
                </p>
              )}
            </div>

            {jams.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Game Jam Entry (Optional)
                </label>
                <select
                  value={jamSlug}
                  onChange={(e) => setJamSlug(e.target.value)}
                  className={fieldClass}
                >
                  <option value="">None (Regular Showcase)</option>
                  {jams
                    .filter((j) => j.status !== "Ended")
                    .map((j) => (
                      <option key={j.slug} value={j.slug}>
                        {j.title} ({j.status})
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Store / Download URL
                </label>
                <input
                  type="url"
                  value={storeUrl}
                  onChange={(e) => setStoreUrl(e.target.value)}
                  placeholder="https://yourgame.itch.io/..."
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
                  placeholder="https://github.com/..."
                  className={fieldClass}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Cover Art, Screenshots & Publish */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-6">
            <h2 className="text-base font-extrabold text-[var(--text)]">
              Cover Artwork
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Upload an image (up to 5MB), paste a URL, or pick a starter theme.
            </p>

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
                  {tagline.trim() || "Your punchy one-line tagline appears here"}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[var(--bg-muted)] px-3 py-2.5 text-xs font-semibold text-[var(--text)] transition hover:opacity-85">
                <Upload className="h-4 w-4 text-[var(--accent)]" />
                {uploadingCover
                  ? "Uploading cover..."
                  : "Upload Cover Image (PNG/JPG/WebP)"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  disabled={uploadingCover}
                  onChange={handleCoverUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="mt-3">
              <input
                type="text"
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="Or paste image URL..."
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

          {/* Multi-Screenshot Uploader */}
          <div className="rounded-3xl bg-[var(--bg-elevated)] p-6">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 text-base font-extrabold text-[var(--text)]">
                <Images className="h-4 w-4 text-[var(--accent)]" />
                Screenshots ({screenshots.length}/5)
              </h2>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Add gameplay screenshots for your game&apos;s gallery.
            </p>

            {screenshots.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {screenshots.map((src, idx) => (
                  <div
                    key={`${src}-${idx}`}
                    className="group relative aspect-video overflow-hidden rounded-xl bg-[var(--bg)]"
                  >
                    <img
                      src={src}
                      alt={`Screenshot ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setScreenshots((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove screenshot"
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white opacity-90 hover:bg-black"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {screenshots.length < 5 && (
              <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[var(--bg-muted)] px-3 py-2.5 text-xs font-semibold text-[var(--text)] transition hover:opacity-85">
                <Upload className="h-4 w-4 text-[var(--accent)]" />
                {uploadingShots
                  ? "Uploading screenshots..."
                  : "Add Screenshots (up to 5)"}
                <input
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  disabled={uploadingShots}
                  onChange={handleScreenshotsUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={uploadingCover || uploadingShots || uploadingBuild}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[var(--accent)] py-4 text-base font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[var(--accent-strong)] active:scale-[0.98] disabled:opacity-50"
          >
            <Rocket className="h-5 w-5" />
            Publish to DevPlay
          </button>
        </div>
      </form>
    </div>
  );
}
