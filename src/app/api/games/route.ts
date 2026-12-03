import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";
import { Game } from "@/types/playforge";

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" }, { status: 200 });
  }

  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const game = (await request.json()) as Game;

    if (!game?.id || !game?.slug || !game?.title || !game?.devHandle) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const [existing] = await pool.execute<RowDataPacket[]>(
      "SELECT slug FROM games WHERE slug = ?",
      [game.slug]
    );
    const finalSlug =
      existing.length > 0 ? `${game.slug}-${Date.now().toString().slice(-4)}` : game.slug;

    await pool.execute(
      `INSERT INTO games
        (id, slug, title, tagline, description, dev_handle, genre, tags_json, platforms_json, status, engine, version, cover_url, screenshots_json, embed_url, store_url, repo_url, upvotes, featured, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        game.id,
        finalSlug,
        game.title,
        game.tagline,
        game.description,
        game.devHandle,
        game.genre,
        JSON.stringify(game.tags ?? []),
        JSON.stringify(game.platforms ?? []),
        game.status,
        game.engine || "Custom",
        game.version || "v0.1.0",
        game.coverUrl,
        JSON.stringify(game.screenshots ?? [game.coverUrl]),
        game.embedUrl ?? null,
        game.storeUrl ?? null,
        game.repoUrl ?? null,
        1,
        0,
        game.createdAt,
      ]
    );

    await pool.execute(
      "INSERT IGNORE INTO game_upvotes (game_id, actor_id) VALUES (?, ?)",
      [game.id, game.devHandle]
    );

    return NextResponse.json({ ok: true, slug: finalSlug }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/games] MySQL error:", err);
    return NextResponse.json({ error: "Failed to save game." }, { status: 500 });
  }
}
