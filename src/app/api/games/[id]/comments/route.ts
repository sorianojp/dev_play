import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionHandle } from "@/lib/auth";
import { GameComment } from "@/types/playforge";

export async function POST(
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
        { error: "Please sign in to post a comment." },
        { status: 401 }
      );
    }

    await ensureDatabaseReady();
    const pool = getPool();
    const { id: gameId } = await context.params;
    const comment = (await request.json()) as GameComment;

    if (!comment?.id || !comment?.body?.trim()) {
      return NextResponse.json({ error: "Comment cannot be empty." }, { status: 400 });
    }

    const [devRows] = await pool.execute<RowDataPacket[]>(
      "SELECT name, avatar_color FROM developers WHERE handle = ? LIMIT 1",
      [sessionHandle]
    );
    const dev = devRows[0];
    if (!dev) {
      return NextResponse.json({ error: "Developer not found." }, { status: 404 });
    }

    await pool.execute(
      `INSERT INTO game_comments
        (id, game_id, author_handle, author_name, author_avatar_color, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        comment.id,
        gameId,
        sessionHandle,
        dev.name,
        dev.avatar_color,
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
