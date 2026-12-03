import mysql, { Pool, RowDataPacket } from "mysql2/promise";
import { SEED_DEVELOPERS, SEED_GAMES } from "@/data/seed";
import { Developer, Game, GameComment, Genre, Platform, ReleaseStatus } from "@/types/playforge";

declare global {
  var __devplayPool: Pool | undefined;
  var __devplayInitPromise: Promise<void> | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error("DATABASE_URL is not configured.");
  }

  if (!global.__devplayPool) {
    const rawUrl = process.env.DATABASE_URL!.trim();
    const parsed = new URL(rawUrl);
    const wantsSsl =
      process.env.DATABASE_SSL === "true" ||
      parsed.searchParams.get("ssl-mode")?.toUpperCase() === "REQUIRED" ||
      parsed.searchParams.get("ssl") === "true";

    global.__devplayPool = mysql.createPool({
      host: parsed.hostname,
      port: parsed.port ? Number(parsed.port) : 3306,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      database: parsed.pathname.replace(/^\//, ""),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      ssl: wantsSsl ? { rejectUnauthorized: false } : undefined,
    });
  }

  return global.__devplayPool;
}

export function parseJsonArray<T = string>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function initSchemaAndSeed(): Promise<void> {
  const pool = getPool();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS developers (
      handle VARCHAR(64) PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      tagline VARCHAR(255) NOT NULL DEFAULT '',
      bio TEXT NOT NULL,
      avatar_color VARCHAR(80) NOT NULL DEFAULT 'from-blue-500 to-cyan-500',
      avatar_initials VARCHAR(8) NOT NULL DEFAULT 'DP',
      location VARCHAR(120) NOT NULL DEFAULT 'Remote',
      website VARCHAR(255) NULL,
      github VARCHAR(255) NULL,
      itch_url VARCHAR(255) NULL,
      badges_json JSON NOT NULL,
      followers INT NOT NULL DEFAULT 0,
      joined_at VARCHAR(32) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS games (
      id VARCHAR(64) PRIMARY KEY,
      slug VARCHAR(120) NOT NULL UNIQUE,
      title VARCHAR(160) NOT NULL,
      tagline VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      dev_handle VARCHAR(64) NOT NULL,
      genre VARCHAR(48) NOT NULL,
      tags_json JSON NOT NULL,
      platforms_json JSON NOT NULL,
      status VARCHAR(48) NOT NULL,
      engine VARCHAR(80) NOT NULL DEFAULT 'Custom',
      version VARCHAR(40) NOT NULL DEFAULT 'v0.1.0',
      cover_url MEDIUMTEXT NOT NULL,
      screenshots_json JSON NOT NULL,
      embed_url VARCHAR(500) NULL,
      store_url VARCHAR(500) NULL,
      repo_url VARCHAR(500) NULL,
      upvotes INT NOT NULL DEFAULT 0,
      featured TINYINT(1) NOT NULL DEFAULT 0,
      created_at VARCHAR(40) NOT NULL,
      CONSTRAINT fk_games_dev FOREIGN KEY (dev_handle) REFERENCES developers(handle) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS game_upvotes (
      game_id VARCHAR(64) NOT NULL,
      actor_id VARCHAR(64) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (game_id, actor_id),
      CONSTRAINT fk_upvotes_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS game_comments (
      id VARCHAR(64) PRIMARY KEY,
      game_id VARCHAR(64) NOT NULL,
      author_handle VARCHAR(64) NOT NULL,
      author_name VARCHAR(120) NOT NULL,
      author_avatar_color VARCHAR(80) NOT NULL DEFAULT 'from-blue-500 to-cyan-500',
      body TEXT NOT NULL,
      created_at VARCHAR(40) NOT NULL,
      CONSTRAINT fk_comments_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS developer_follows (
      follower_handle VARCHAR(64) NOT NULL,
      target_handle VARCHAR(64) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (follower_handle, target_handle),
      CONSTRAINT fk_follows_target FOREIGN KEY (target_handle) REFERENCES developers(handle) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS auth_accounts (
      handle VARCHAR(64) PRIMARY KEY,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_auth_dev FOREIGN KEY (handle) REFERENCES developers(handle) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS auth_sessions (
      token_hash VARCHAR(64) PRIMARY KEY,
      handle VARCHAR(64) NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_sessions_handle (handle),
      CONSTRAINT fk_sessions_dev FOREIGN KEY (handle) REFERENCES developers(handle) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [countRows] = await pool.query<RowDataPacket[]>(
    "SELECT COUNT(*) AS total FROM developers"
  );
  const totalDevs = Number(countRows[0]?.total ?? 0);

  if (totalDevs === 0) {
    for (const dev of SEED_DEVELOPERS) {
      await pool.execute(
        `INSERT IGNORE INTO developers
          (handle, name, tagline, bio, avatar_color, avatar_initials, location, website, github, itch_url, badges_json, followers, joined_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          dev.handle,
          dev.name,
          dev.tagline,
          dev.bio,
          dev.avatarColor,
          dev.avatarInitials,
          dev.location,
          dev.website ?? null,
          dev.github ?? null,
          dev.itchUrl ?? null,
          JSON.stringify(dev.badges),
          dev.followers,
          dev.joinedAt,
        ]
      );
    }

    for (const game of SEED_GAMES) {
      await pool.execute(
        `INSERT IGNORE INTO games
          (id, slug, title, tagline, description, dev_handle, genre, tags_json, platforms_json, status, engine, version, cover_url, screenshots_json, embed_url, store_url, repo_url, upvotes, featured, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          game.id,
          game.slug,
          game.title,
          game.tagline,
          game.description,
          game.devHandle,
          game.genre,
          JSON.stringify(game.tags),
          JSON.stringify(game.platforms),
          game.status,
          game.engine,
          game.version,
          game.coverUrl,
          JSON.stringify(game.screenshots),
          game.embedUrl ?? null,
          game.storeUrl ?? null,
          game.repoUrl ?? null,
          game.upvotes,
          game.featured ? 1 : 0,
          game.createdAt,
        ]
      );

      for (const actorId of game.upvotedBy) {
        await pool.execute(
          "INSERT IGNORE INTO game_upvotes (game_id, actor_id) VALUES (?, ?)",
          [game.id, actorId]
        );
      }

      for (const c of game.comments) {
        await pool.execute(
          `INSERT IGNORE INTO game_comments
            (id, game_id, author_handle, author_name, author_avatar_color, body, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            c.id,
            game.id,
            c.authorHandle,
            c.authorName,
            c.authorAvatarColor,
            c.body,
            c.createdAt,
          ]
        );
      }
    }

    await pool.execute(
      "INSERT IGNORE INTO developer_follows (follower_handle, target_handle) VALUES (?, ?)",
      ["kaivector", "mira_pixel"]
    );
  }
}

export async function ensureDatabaseReady(): Promise<void> {
  if (!global.__devplayInitPromise) {
    global.__devplayInitPromise = initSchemaAndSeed().catch((err) => {
      global.__devplayInitPromise = undefined;
      throw err;
    });
  }
  await global.__devplayInitPromise;
}

export async function fetchAllData(actorHandle?: string | null): Promise<{
  developers: Developer[];
  games: Game[];
  followedHandles: string[];
}> {
  await ensureDatabaseReady();
  const pool = getPool();

  const [devRows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM developers ORDER BY followers DESC, joined_at ASC"
  );
  const [gameRows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM games ORDER BY created_at DESC"
  );
  const [upvoteRows] = await pool.query<RowDataPacket[]>(
    "SELECT game_id, actor_id FROM game_upvotes"
  );
  const [commentRows] = await pool.query<RowDataPacket[]>(
    "SELECT * FROM game_comments ORDER BY created_at DESC"
  );

  const upvotesByGame = new Map<string, string[]>();
  for (const row of upvoteRows) {
    const list = upvotesByGame.get(row.game_id) ?? [];
    list.push(row.actor_id);
    upvotesByGame.set(row.game_id, list);
  }

  const commentsByGame = new Map<string, GameComment[]>();
  for (const row of commentRows) {
    const list = commentsByGame.get(row.game_id) ?? [];
    list.push({
      id: row.id,
      authorHandle: row.author_handle,
      authorName: row.author_name,
      authorAvatarColor: row.author_avatar_color,
      body: row.body,
      createdAt: row.created_at,
    });
    commentsByGame.set(row.game_id, list);
  }

  const developers: Developer[] = devRows.map((row) => ({
    handle: row.handle,
    name: row.name,
    tagline: row.tagline,
    bio: row.bio,
    avatarColor: row.avatar_color,
    avatarInitials: row.avatar_initials,
    location: row.location,
    website: row.website ?? undefined,
    github: row.github ?? undefined,
    itchUrl: row.itch_url ?? undefined,
    badges: parseJsonArray<string>(row.badges_json),
    followers: Number(row.followers ?? 0),
    joinedAt: row.joined_at,
  }));

  const games: Game[] = gameRows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    tagline: row.tagline,
    description: row.description,
    devHandle: row.dev_handle,
    genre: row.genre as Genre,
    tags: parseJsonArray<string>(row.tags_json),
    platforms: parseJsonArray<Platform>(row.platforms_json),
    status: row.status as ReleaseStatus,
    engine: row.engine,
    version: row.version,
    coverUrl: row.cover_url,
    screenshots: parseJsonArray<string>(row.screenshots_json),
    embedUrl: row.embed_url ?? undefined,
    storeUrl: row.store_url ?? undefined,
    repoUrl: row.repo_url ?? undefined,
    upvotes: Number(row.upvotes ?? 0),
    upvotedBy: upvotesByGame.get(row.id) ?? [],
    comments: commentsByGame.get(row.id) ?? [],
    createdAt: row.created_at,
    featured: Boolean(row.featured),
  }));

  let followedHandles: string[] = [];
  if (actorHandle) {
    const [followRows] = await pool.execute<RowDataPacket[]>(
      "SELECT target_handle FROM developer_follows WHERE follower_handle = ?",
      [actorHandle]
    );
    followedHandles = followRows.map((r) => String(r.target_handle));
  }

  return { developers, games, followedHandles };
}
