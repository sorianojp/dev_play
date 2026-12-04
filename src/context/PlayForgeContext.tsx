"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  Developer,
  Game,
  GameJam,
  Genre,
  Platform,
  ReleaseStatus,
} from "@/types/playforge";
import { SEED_DEVELOPERS, SEED_GAMES } from "@/data/seed";

const STORAGE_KEY = "devplay_store_v1";

interface PersistedState {
  games: Game[];
  developers: Developer[];
  currentUserHandle: string | null;
  followedHandles: string[];
}

export interface NewGameInput {
  title: string;
  tagline: string;
  description: string;
  genre: Genre;
  tags: string[];
  platforms: Platform[];
  status: ReleaseStatus;
  engine: string;
  version: string;
  coverUrl: string;
  screenshots: string[];
  embedUrl?: string;
  downloadUrl?: string;
  downloadLabel?: string;
  jamSlug?: string;
  storeUrl?: string;
  repoUrl?: string;
}

export interface NewDeveloperInput {
  email?: string;
  password?: string;
  handle: string;
  name: string;
  tagline: string;
  bio: string;
  location: string;
  website?: string;
  github?: string;
  itchUrl?: string;
}

interface PlayForgeContextValue {
  games: Game[];
  developers: Developer[];
  jams: GameJam[];
  currentUser: Developer | null;
  followedHandles: string[];
  hydrated: boolean;
  storageMode: "local" | "mysql";
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInAs: (handle: string) => void;
  loginWithEmail: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  signUp: (input: NewDeveloperInput) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updateCurrentProfile: (
    patch: Partial<
      Pick<
        Developer,
        "name" | "tagline" | "bio" | "location" | "website" | "github" | "itchUrl"
      >
    >
  ) => void;
  toggleUpvote: (gameId: string) => void;
  recordPlay: (gameId: string) => void;
  hasUpvoted: (game: Game) => boolean;
  addComment: (gameId: string, body: string) => boolean;
  submitGame: (input: NewGameInput) => Game | null;
  updateGame: (
    gameId: string,
    input: NewGameInput
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteGame: (gameId: string) => Promise<{ ok: boolean; error?: string }>;
  toggleFollowDev: (handle: string) => void;
  getDeveloper: (handle: string) => Developer | undefined;
  getGameBySlug: (slug: string) => Game | undefined;
  resetDemoData: () => void;
}

const PlayForgeContext = createContext<PlayForgeContextValue | null>(null);

const AVATAR_GRADIENTS = [
  "from-cyan-400 to-fuchsia-500",
  "from-emerald-400 to-teal-500",
  "from-amber-400 to-orange-500",
  "from-violet-400 to-indigo-500",
  "from-rose-400 to-pink-500",
  "from-sky-400 to-blue-600",
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function PlayForgeProvider({ children }: { children: React.ReactNode }) {
  const [games, setGames] = useState<Game[]>([]);
  const [developers, setDevelopers] = useState<Developer[]>([]);
  const [jams, setJams] = useState<GameJam[]>([]);
  const [currentUserHandle, setCurrentUserHandle] = useState<string | null>(null);
  const [followedHandles, setFollowedHandles] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [storageMode, setStorageMode] = useState<"local" | "mysql">("local");
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const loadBootstrap = async () => {
    const res = await fetch("/api/bootstrap");
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.mode === "mysql") {
      setStorageMode("mysql");
      setDevelopers(Array.isArray(data.developers) ? data.developers : []);
      setGames(Array.isArray(data.games) ? data.games : []);
      setJams(Array.isArray(data.jams) ? data.jams : []);
      setCurrentUserHandle(data.currentUserHandle ?? null);
      setFollowedHandles(Array.isArray(data.followedHandles) ? data.followedHandles : []);
    }
    return data;
  };

  useEffect(() => {
    let cancelled = false;

    fetch("/api/bootstrap")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.mode === "mysql") {
          setStorageMode("mysql");
          setDevelopers(Array.isArray(data.developers) ? data.developers : []);
          setGames(Array.isArray(data.games) ? data.games : []);
          setJams(Array.isArray(data.jams) ? data.jams : []);
          setCurrentUserHandle(data.currentUserHandle ?? null);
          setFollowedHandles(
            Array.isArray(data.followedHandles) ? data.followedHandles : []
          );
          return;
        }

        // Local fallback mode when DATABASE_URL is not configured
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as Partial<PersistedState>;
            if (Array.isArray(parsed.games) && parsed.games.length > 0) {
              setGames(parsed.games);
            } else {
              setGames(SEED_GAMES);
            }
            if (Array.isArray(parsed.developers) && parsed.developers.length > 0) {
              setDevelopers(parsed.developers);
            } else {
              setDevelopers(SEED_DEVELOPERS);
            }
            if (parsed.currentUserHandle !== undefined) {
              setCurrentUserHandle(parsed.currentUserHandle);
            } else {
              setCurrentUserHandle("kaivector");
            }
            if (Array.isArray(parsed.followedHandles)) {
              setFollowedHandles(parsed.followedHandles);
            }
          } else {
            setGames(SEED_GAMES);
            setDevelopers(SEED_DEVELOPERS);
            setCurrentUserHandle("kaivector");
            setFollowedHandles(["mira_pixel"]);
          }
        } catch {
          setGames(SEED_GAMES);
          setDevelopers(SEED_DEVELOPERS);
          setCurrentUserHandle("kaivector");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGames(SEED_GAMES);
          setDevelopers(SEED_DEVELOPERS);
          setCurrentUserHandle("kaivector");
        }
      })
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || storageMode !== "local") return;
    try {
      const state: PersistedState = {
        games,
        developers,
        currentUserHandle,
        followedHandles,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [games, developers, currentUserHandle, followedHandles, hydrated, storageMode]);

  const currentUser =
    developers.find((d) => d.handle === currentUserHandle) ?? null;

  const actorId = currentUser?.handle ?? "guest_player";

  const openAuthModal = () => setAuthModalOpen(true);
  const closeAuthModal = () => setAuthModalOpen(false);

  const signInAs = (handle: string) => {
    if (storageMode === "mysql") return;
    if (developers.some((d) => d.handle === handle)) {
      setCurrentUserHandle(handle);
      setAuthModalOpen(false);
    }
  };

  const loginWithEmail = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error ?? "Invalid email or password." };
      }
      await loadBootstrap();
      setAuthModalOpen(false);
      return { ok: true };
    } catch {
      return { ok: false, error: "Network error. Please try again." };
    }
  };

  const signUp = async (
    input: NewDeveloperInput
  ): Promise<{ ok: boolean; error?: string }> => {
    if (storageMode === "mysql") {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error ?? "Could not create account." };
        }
        await loadBootstrap();
        setAuthModalOpen(false);
        return { ok: true };
      } catch {
        return { ok: false, error: "Network error. Please try again." };
      }
    }

    const cleanHandle = input.handle
      .toLowerCase()
      .replace(/^@/, "")
      .replace(/[^a-z0-9_]/g, "");

    if (cleanHandle.length < 3) {
      return {
        ok: false,
        error: "Handle must be at least 3 letters, numbers, or underscores.",
      };
    }
    if (developers.some((d) => d.handle === cleanHandle)) {
      return { ok: false, error: "That handle is already taken. Try another one." };
    }

    const parts = input.name.trim().split(/\s+/);
    const initials = (
      (parts[0]?.[0] ?? "D") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "V")
    ).toUpperCase();

    const newDev: Developer = {
      handle: cleanHandle,
      name: input.name.trim(),
      tagline: input.tagline.trim() || "Indie game developer on DevPlay",
      bio: input.bio.trim() || "Shipping playable experiments and indie worlds.",
      avatarColor:
        AVATAR_GRADIENTS[developers.length % AVATAR_GRADIENTS.length],
      avatarInitials: initials,
      location: input.location.trim() || "Remote",
      website: input.website?.trim() || undefined,
      github: input.github?.trim() || undefined,
      itchUrl: input.itchUrl?.trim() || undefined,
      joinedAt: new Date().toISOString().slice(0, 10),
      badges: ["Creator"],
      followers: 0,
    };

    setDevelopers((prev) => [newDev, ...prev]);
    setCurrentUserHandle(cleanHandle);
    setAuthModalOpen(false);
    return { ok: true };
  };

  const signOut = async () => {
    if (storageMode === "mysql") {
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
      setFollowedHandles([]);
    }
    setCurrentUserHandle(null);
  };

  const updateCurrentProfile: PlayForgeContextValue["updateCurrentProfile"] = (
    patch
  ) => {
    if (!currentUserHandle) return;
    setDevelopers((prev) =>
      prev.map((d) => (d.handle === currentUserHandle ? { ...d, ...patch } : d))
    );

    if (storageMode === "mysql") {
      fetch(`/api/devs/${encodeURIComponent(currentUserHandle)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      }).catch(() => {});
    }
  };

  const hasUpvoted = (game: Game) => game.upvotedBy.includes(actorId);

  const toggleUpvote = (gameId: string) => {
    setGames((prev) =>
      prev.map((g) => {
        if (g.id !== gameId) return g;
        const already = g.upvotedBy.includes(actorId);
        return {
          ...g,
          upvotes: already ? Math.max(0, g.upvotes - 1) : g.upvotes + 1,
          upvotedBy: already
            ? g.upvotedBy.filter((id) => id !== actorId)
            : [...g.upvotedBy, actorId],
        };
      })
    );

    if (storageMode === "mysql") {
      fetch(`/api/games/${encodeURIComponent(gameId)}/upvote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actorId }),
      }).catch(() => {});
    }
  };

  const recordPlay = (gameId: string) => {
    setGames((prev) =>
      prev.map((g) =>
        g.id === gameId ? { ...g, plays: (g.plays ?? 0) + 1 } : g
      )
    );
    if (storageMode === "mysql") {
      fetch(`/api/games/${encodeURIComponent(gameId)}/play`, {
        method: "POST",
      }).catch(() => {});
    }
  };

  const addComment = (gameId: string, body: string): boolean => {
    const trimmed = body.trim();
    if (!trimmed) return false;
    if (!currentUser) {
      setAuthModalOpen(true);
      return false;
    }

    const newComment = {
      id: `c-${Date.now()}`,
      authorHandle: currentUser.handle,
      authorName: currentUser.name,
      authorAvatarColor: currentUser.avatarColor,
      body: trimmed,
      createdAt: new Date().toISOString(),
    };

    setGames((prev) =>
      prev.map((g) =>
        g.id === gameId ? { ...g, comments: [newComment, ...g.comments] } : g
      )
    );

    if (storageMode === "mysql") {
      fetch(`/api/games/${encodeURIComponent(gameId)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newComment),
      }).catch(() => {});
    }

    return true;
  };

  const submitGame = (input: NewGameInput): Game | null => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return null;
    }

    const baseSlug = slugify(input.title) || "indie-game";
    const uniqueSlug = games.some((g) => g.slug === baseSlug)
      ? `${baseSlug}-${Date.now().toString().slice(-4)}`
      : baseSlug;

    const newGame: Game = {
      id: `game-${Date.now()}`,
      slug: uniqueSlug,
      title: input.title.trim(),
      tagline: input.tagline.trim(),
      description: input.description.trim(),
      devHandle: currentUser.handle,
      genre: input.genre,
      tags: input.tags,
      platforms: input.platforms,
      status: input.status,
      engine: input.engine.trim() || "Custom",
      version: input.version.trim() || "v0.1.0",
      coverUrl: input.coverUrl.trim() || "/covers/neon-drift.svg",
      screenshots:
        input.screenshots.length > 0
          ? input.screenshots
          : [input.coverUrl.trim() || "/covers/neon-drift.svg"],
      embedUrl: input.embedUrl?.trim() || undefined,
      downloadUrl: input.downloadUrl?.trim() || undefined,
      downloadLabel: input.downloadLabel?.trim() || undefined,
      jamSlug: input.jamSlug?.trim() || undefined,
      storeUrl: input.storeUrl?.trim() || undefined,
      repoUrl: input.repoUrl?.trim() || undefined,
      upvotes: 1,
      upvotedBy: [currentUser.handle],
      comments: [],
      createdAt: new Date().toISOString(),
      featured: false,
    };

    setGames((prev) => [newGame, ...prev]);

    if (storageMode === "mysql") {
      fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newGame),
      }).catch(() => {});
    }

    return newGame;
  };

  const updateGame = async (
    gameId: string,
    input: NewGameInput
  ): Promise<{ ok: boolean; error?: string }> => {
    const existing = games.find((g) => g.id === gameId);
    if (!existing || !currentUser || existing.devHandle !== currentUser.handle) {
      return { ok: false, error: "You can only edit your own games." };
    }

    const updatedFields = {
      title: input.title.trim(),
      tagline: input.tagline.trim(),
      description: input.description.trim(),
      genre: input.genre,
      tags: input.tags,
      platforms: input.platforms,
      status: input.status,
      engine: input.engine.trim() || "Custom",
      version: input.version.trim() || "v0.1.0",
      coverUrl: input.coverUrl.trim() || "/covers/neon-drift.svg",
      screenshots:
        input.screenshots.length > 0
          ? input.screenshots
          : [input.coverUrl.trim() || "/covers/neon-drift.svg"],
      embedUrl: input.embedUrl?.trim() || undefined,
      downloadUrl: input.downloadUrl?.trim() || undefined,
      downloadLabel: input.downloadLabel?.trim() || undefined,
      jamSlug: input.jamSlug?.trim() || undefined,
      storeUrl: input.storeUrl?.trim() || undefined,
      repoUrl: input.repoUrl?.trim() || undefined,
    };

    if (storageMode === "mysql") {
      try {
        const res = await fetch(`/api/games/${encodeURIComponent(gameId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedFields),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error ?? "Failed to update game." };
        }
      } catch {
        return { ok: false, error: "Network error. Please try again." };
      }
    }

    setGames((prev) =>
      prev.map((g) => (g.id === gameId ? { ...g, ...updatedFields } : g))
    );
    return { ok: true };
  };

  const deleteGame = async (
    gameId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const existing = games.find((g) => g.id === gameId);
    if (!existing || !currentUser || existing.devHandle !== currentUser.handle) {
      return { ok: false, error: "You can only delete your own games." };
    }

    if (storageMode === "mysql") {
      try {
        const res = await fetch(`/api/games/${encodeURIComponent(gameId)}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error ?? "Failed to delete game." };
        }
      } catch {
        return { ok: false, error: "Network error. Please try again." };
      }
    }

    setGames((prev) => prev.filter((g) => g.id !== gameId));
    return { ok: true };
  };

  const toggleFollowDev = (handle: string) => {
    if (storageMode === "mysql" && !currentUser) {
      setAuthModalOpen(true);
      return;
    }

    const isFollowing = followedHandles.includes(handle);
    setFollowedHandles((prev) =>
      isFollowing ? prev.filter((h) => h !== handle) : [...prev, handle]
    );
    setDevelopers((prev) =>
      prev.map((d) =>
        d.handle === handle
          ? {
              ...d,
              followers: isFollowing
                ? Math.max(0, d.followers - 1)
                : d.followers + 1,
            }
          : d
      )
    );

    if (storageMode === "mysql") {
      fetch(`/api/devs/${encodeURIComponent(handle)}/follow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }).catch(() => {});
    }
  };

  const getDeveloper = (handle: string) =>
    developers.find((d) => d.handle === handle);

  const getGameBySlug = (slug: string) =>
    games.find((g) => g.slug === slug);

  const resetDemoData = () => {
    if (storageMode === "mysql") return;
    setGames(SEED_GAMES);
    setDevelopers(SEED_DEVELOPERS);
    setCurrentUserHandle("kaivector");
    setFollowedHandles(["mira_pixel"]);
    window.localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <PlayForgeContext.Provider
      value={{
        games,
        developers,
        jams,
        currentUser,
        followedHandles,
        hydrated,
        storageMode,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        signInAs,
        loginWithEmail,
        signUp,
        signOut,
        updateCurrentProfile,
        toggleUpvote,
        recordPlay,
        hasUpvoted,
        addComment,
        submitGame,
        updateGame,
        deleteGame,
        toggleFollowDev,
        getDeveloper,
        getGameBySlug,
        resetDemoData,
      }}
    >
      {children}
    </PlayForgeContext.Provider>
  );
}

export function usePlayForge() {
  const ctx = useContext(PlayForgeContext);
  if (!ctx) {
    throw new Error("usePlayForge must be used within a PlayForgeProvider");
  }
  return ctx;
}
