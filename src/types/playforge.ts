export type Platform =
  | "Web"
  | "Windows"
  | "macOS"
  | "Linux"
  | "Steam Deck"
  | "Switch"
  | "iOS"
  | "Android";

export type Genre =
  | "Arcade"
  | "Action"
  | "Metroidvania"
  | "Roguelike"
  | "Cozy"
  | "Puzzle"
  | "RPG"
  | "Strategy"
  | "Simulation";

export type ReleaseStatus =
  | "Playable Demo"
  | "Released"
  | "In Development"
  | "Game Jam";

export interface Developer {
  handle: string;
  name: string;
  tagline: string;
  bio: string;
  avatarColor: string;
  avatarInitials: string;
  location: string;
  website?: string;
  github?: string;
  itchUrl?: string;
  joinedAt: string;
  badges: string[];
  followers: number;
}

export interface GameComment {
  id: string;
  authorHandle: string;
  authorName: string;
  authorAvatarColor: string;
  body: string;
  createdAt: string;
}

export interface Game {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  devHandle: string;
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
  upvotes: number;
  plays?: number;
  upvotedBy: string[];
  comments: GameComment[];
  createdAt: string;
  featured?: boolean;
}

export interface GameJam {
  slug: string;
  title: string;
  theme: string;
  description: string;
  startsAt: string;
  endsAt: string;
  status: "Active" | "Upcoming" | "Ended";
  createdAt: string;
}

export const ALL_GENRES: Genre[] = [
  "Arcade",
  "Action",
  "Metroidvania",
  "Roguelike",
  "Cozy",
  "Puzzle",
  "RPG",
  "Strategy",
  "Simulation",
];

export const ALL_PLATFORMS: Platform[] = [
  "Web",
  "Windows",
  "macOS",
  "Linux",
  "Steam Deck",
  "Switch",
  "iOS",
  "Android",
];

export const ALL_STATUSES: ReleaseStatus[] = [
  "Playable Demo",
  "Released",
  "In Development",
  "Game Jam",
];
