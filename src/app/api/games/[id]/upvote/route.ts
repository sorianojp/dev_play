import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionHandle } from "@/lib/auth";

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
    const sessionHandle = await getSessionHandle();
    const body = (await request.json()) as { actorId?: string };
    const actorId = sessionHandle ?? body.actorId;

    if (!actorId) {
      return NextResponse.json({ error: "actorId is required." }, { status: 400 });
    }

    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT 1 FROM game_upvotes WHERE game_id = ? AND actor_id = ?",
      [gameId, actorId]
    );

    if (rows.length > 0) {
      await pool.execute(
        "DELETE FROM game_upvotes WHERE game_id = ? AND actor_id = ?",
        [gameId, actorId]
      );
      await pool.execute(
        "UPDATE games SET upvotes = GREATEST(0, upvotes - 1) WHERE id = ?",
        [gameId]
      );
      return NextResponse.json({ ok: true, upvoted: false });
    }

    await pool.execute(
      "INSERT INTO game_upvotes (game_id, actor_id) VALUES (?, ?)",
      [gameId, actorId]
    );
    await pool.execute(
      "UPDATE games SET upvotes = upvotes + 1 WHERE id = ?",
      [gameId]
    );
    return NextResponse.json({ ok: true, upvoted: true });
  } catch (err) {
    console.error("[POST /api/games/[id]/upvote] MySQL error:", err);
    return NextResponse.json({ error: "Failed to toggle upvote." }, { status: 500 });
  }
}
