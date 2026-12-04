"use client";

import { useEffect, useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

interface GameShareBarProps {
  slug: string;
  title: string;
  tagline?: string;
}

export function GameShareBar({ slug, title, tagline }: GameShareBarProps) {
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    setCanNativeShare(
      typeof navigator !== "undefined" && typeof navigator.share === "function"
    );
  }, []);

  const gameUrl = `https://devplay.mycampus.ph/games/${encodeURIComponent(slug)}`;
  const shareText = tagline
    ? `Play "${title}" on DevPlay — ${tagline}`
    : `Check out "${title}" on DevPlay!`;

  const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
    gameUrl
  )}&quote=${encodeURIComponent(shareText)}`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
    gameUrl
  )}`;
  const xUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(
    shareText
  )}&url=${encodeURIComponent(gameUrl)}&hashtags=DevPlay,IndieGames`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(gameUrl);
    } catch {
      const input = document.createElement("input");
      input.value = gameUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `${title} | DevPlay`,
        text: shareText,
        url: gameUrl,
      });
    } catch {
      // cancelled
    }
  };

  const btnBase =
    "inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-muted)] active:scale-[0.98]";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
        Share:
      </span>

      <a
        href={fbUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={btnBase}
        aria-label="Share game on Facebook"
      >
        <svg
          className="h-3.5 w-3.5 shrink-0 fill-[#1877f2]"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.77l-.44 2.91h-2.33V22c4.78-.76 8.43-4.92 8.43-9.94Z" />
        </svg>
        <span>Facebook</span>
      </a>

      <a
        href={linkedInUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={btnBase}
        aria-label="Share game on LinkedIn"
      >
        <svg
          className="h-3.5 w-3.5 shrink-0 fill-[#0a66c2]"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
        </svg>
        <span>LinkedIn</span>
      </a>

      <a
        href={xUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={btnBase}
        aria-label="Share game on X"
      >
        <svg
          className="h-3.5 w-3.5 shrink-0 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
        <span>X</span>
      </a>

      <button
        type="button"
        onClick={handleCopy}
        className={btnBase}
        aria-label="Copy game link"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
        ) : (
          <Link2 className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
        )}
        <span>{copied ? "Link Copied" : "Copy Link"}</span>
      </button>

      {canNativeShare && (
        <button
          type="button"
          onClick={handleNativeShare}
          className={btnBase}
          aria-label="Share via device menu"
        >
          <Share2 className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
          <span>More</span>
        </button>
      )}
    </div>
  );
}
