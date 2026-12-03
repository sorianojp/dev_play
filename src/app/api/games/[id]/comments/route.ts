import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";
import { GameComment } from "@/types/playforge";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const { id: gameId } = await context.params;
    const comment = (await request.json()) as GameComment;

    if (!comment?.id || !comment?.authorHandle || !comment?.body?.trim()) {
      return NextResponse.json({ error: "Invalid comment payload." }, { status: 400 });
    }

    await pool.execute(
      `INSERT INTO game_comments
        (id, game_id, author_handle, author_name, author_avatar_color, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        comment.id,
        gameId,
        comment.authorHandle,
        comment.authorName,
        comment.authorAvatarColor,
        comment.body.trim(),
        comment.createdAt,
      ]
    );

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/games/[id]/comments] MySQL error:", err);
    return NextResponse.json({ error: "Failed to post comment." }, { status: 500 });
  }
}
