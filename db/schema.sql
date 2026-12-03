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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
  plays INT NOT NULL DEFAULT 0,
  featured TINYINT(1) NOT NULL DEFAULT 0,
  created_at VARCHAR(40) NOT NULL,
  CONSTRAINT fk_games_dev FOREIGN KEY (dev_handle) REFERENCES developers(handle) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS game_upvotes (
  game_id VARCHAR(64) NOT NULL,
  actor_id VARCHAR(64) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (game_id, actor_id),
  CONSTRAINT fk_upvotes_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS game_comments (
  id VARCHAR(64) PRIMARY KEY,
  game_id VARCHAR(64) NOT NULL,
  author_handle VARCHAR(64) NOT NULL,
  author_name VARCHAR(120) NOT NULL,
  author_avatar_color VARCHAR(80) NOT NULL DEFAULT 'from-blue-500 to-cyan-500',
  body TEXT NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  CONSTRAINT fk_comments_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS developer_follows (
  follower_handle VARCHAR(64) NOT NULL,
  target_handle VARCHAR(64) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (follower_handle, target_handle),
  CONSTRAINT fk_follows_target FOREIGN KEY (target_handle) REFERENCES developers(handle) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auth_accounts (
  handle VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_auth_dev FOREIGN KEY (handle) REFERENCES developers(handle) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash VARCHAR(64) PRIMARY KEY,
  handle VARCHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sessions_handle (handle),
  CONSTRAINT fk_sessions_dev FOREIGN KEY (handle) REFERENCES developers(handle) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
