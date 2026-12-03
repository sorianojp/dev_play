"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X, Gamepad2, User, ArrowRight } from "lucide-react";
import { usePlayForge } from "@/context/PlayForgeContext";

export function SearchModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const { games, developers } = usePlayForge();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setTimeout(() => inputRef.current?.focus(), 20);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const q = query.trim().toLowerCase();

  const matchedGames = useMemo(() => {
    if (!q) return games.slice(0, 5);
    return games
      .filter((g) =>
        [g.title, g.tagline, g.genre, g.engine, g.devHandle, ...g.tags]
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6);
  }, [games, q]);

  const matchedDevs = useMemo(() => {
    if (!q) return developers.slice(0, 3);
    return developers
      .filter((d) =>
        [d.name, d.handle, d.tagline, d.location]
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 4);
  }, [developers, q]);

  const go = (href: string) => {
    setQuery("");
    onClose();
    router.push(href);
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-label="Quick search"
      className="m-auto mt-20 w-full max-w-xl rounded-3xl bg-[var(--bg-elevated)] p-0 text-[var(--text)] shadow-2xl"
    >
      <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-4">
        <Search className="h-4 w-4 shrink-0 text-[var(--text-subtle)]" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search games, tags, engines, or developers..."
          className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
        />
        <button
          type="button"
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--text-muted)] hover:text-[var(--text)]"
          aria-label="Close search"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="max-h-[60vh] overflow-y-auto p-4 space-y-5">
        {matchedGames.length === 0 && matchedDevs.length === 0 ? (
          <p className="py-8 text-center text-sm text-[var(--text-muted)]">
            No matching games or developers.
          </p>
        ) : (
          <>
            {matchedGames.length > 0 && (
              <div>
                <div className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-subtle)]">
                  Games
                </div>
                <div className="space-y-1">
                  {matchedGames.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => go(`/games/${g.slug}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-[var(--bg-muted)]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <Gamepad2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-[var(--text)]">
                            {g.title}
                          </div>
                          <div className="truncate text-xs text-[var(--text-muted)]">
                            {g.genre} · {g.tagline}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)]" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {matchedDevs.length > 0 && (
              <div>
                <div className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-subtle)]">
                  Developers
                </div>
                <div className="space-y-1">
                  {matchedDevs.map((d) => (
                    <button
                      key={d.handle}
                      type="button"
                      onClick={() => go(`/devs/${d.handle}`)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-[var(--bg-muted)]"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <User className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-[var(--text)]">
                            {d.name}{" "}
                            <span className="font-mono text-xs font-normal text-[var(--text-subtle)]">
                              @{d.handle}
                            </span>
                          </div>
                          <div className="truncate text-xs text-[var(--text-muted)]">
                            {d.tagline}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)]" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] px-5 py-2.5 text-[11px] text-[var(--text-subtle)]">
        <span>Quick jump to any game or developer</span>
        <span>ESC to close</span>
      </div>
    </dialog>
  );
}
