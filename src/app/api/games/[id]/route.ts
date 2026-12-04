import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionHandle } from "@/lib/auth";
import { Genre, Platform, ReleaseStatus } from "@/types/playforge";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  try {
    const sessionHandle = await getSessionHandle();
    if (!sessionHandle) {
      return NextResponse.json(
        { error: "Please sign in to edit this game." },
        { status: 401 }
      );
    }

    await ensureDatabaseReady();
    const pool = getPool();
    const { id } = await context.params;

    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT dev_handle FROM games WHERE id = ? LIMIT 1",
      [id]
    );
    if (rows.length === 0) {
      return NextResponse.json({ error: "Game not found." }, { status: 404 });
    }
    if (String(rows[0].dev_handle) !== sessionHandle) {
      return NextResponse.json(
        { error: "You can only edit your own games." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      title?: string;
      tagline?: string;
      description?: string;
      genre?: Genre;
      tags?: string[];
      platforms?: Platform[];
      status?: ReleaseStatus;
      engine?: string;
      version?: string;
      coverUrl?: string;
      screenshots?: string[];
      embedUrl?: string | null;
      downloadUrl?: string | null;
      downloadLabel?: string | null;
      jamSlug?: string | null;
      storeUrl?: string | null;
      repoUrl?: string | null;
    };

    if (!body.title?.trim() || !body.tagline?.trim() || !body.description?.trim()) {
      return NextResponse.json(
        { error: "Title, tagline, and description are required." },
        { status: 400 }
      );
    }

    const coverUrl = body.coverUrl?.trim() || "/covers/neon-drift.svg";
    const screenshots =
      Array.isArray(body.screenshots) && body.screenshots.length > 0
        ? body.screenshots
        : [coverUrl];

    await pool.execute(
      `UPDATE games
       SET title = ?,
           tagline = ?,
           description = ?,
           genre = ?,
           tags_json = ?,
           platforms_json = ?,
           status = ?,
           engine = ?,
           version = ?,
           cover_url = ?,
           screenshots_json = ?,
           embed_url = ?,
           download_url = ?,
           download_label = ?,
           jam_slug = ?,
           store_url = ?,
           repo_url = ?
       WHERE id = ? AND dev_handle = ?`,
      [
        body.title.trim(),
        body.tagline.trim(),
        body.description.trim(),
        body.genre ?? "Arcade",
        JSON.stringify(body.tags ?? []),
        JSON.stringify(body.platforms ?? []),
        body.status ?? "Playable Demo",
        body.engine?.trim() || "Custom",
        body.version?.trim() || "v0.1.0",
        coverUrl,
        JSON.stringify(screenshots),
        body.embedUrl?.trim() || null,
        body.downloadUrl?.trim() || null,
        body.downloadLabel?.trim() || null,
        body.jamSlug?.trim() || null,
        body.storeUrl?.trim() || null,
        body.repoUrl?.trim() || null,
        id,
        sessionHandle,
      ]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PATCH /api/games/[id]] MySQL error:", err);
    return NextResponse.json(
      { error: "Failed to update game." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  try {
    const sessionHandle = await getSessionHandle();
    if (!sessionHandle) {
      return NextResponse.json(
        { error: "Please sign in to delete this game." },
        { status: 401 }
      );
    }

    await ensureDatabaseReady();
    const pool = getPool();
    const { id } = await context.params;

    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT dev_handle FROM games WHERE id = ? LIMIT 1",
      [id]
    );
    if (rows.length === 0) {
      return NextResponse.json({ error: "Game not found." }, { status: 404 });
    }
    if (String(rows[0].dev_handle) !== sessionHandle) {
      return NextResponse.json(
        { error: "You can only delete your own games." },
        { status: 403 }
      );
    }

    await pool.execute("DELETE FROM games WHERE id = ? AND dev_handle = ?", [
      id,
      sessionHandle,
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/games/[id]] MySQL error:", err);
    return NextResponse.json(
      { error: "Failed to delete game." },
      { status: 500 }
    );
  }
}
