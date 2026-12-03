import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionHandle } from "@/lib/auth";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ handle: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  try {
    const sessionHandle = await getSessionHandle();
    if (!sessionHandle) {
      return NextResponse.json(
        { error: "Please sign in to follow developers." },
        { status: 401 }
      );
    }

    await ensureDatabaseReady();
    const pool = getPool();
    const { handle: targetHandle } = await context.params;

    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT 1 FROM developer_follows WHERE follower_handle = ? AND target_handle = ?",
      [sessionHandle, targetHandle]
    );

    if (rows.length > 0) {
      await pool.execute(
        "DELETE FROM developer_follows WHERE follower_handle = ? AND target_handle = ?",
        [sessionHandle, targetHandle]
      );
      await pool.execute(
        "UPDATE developers SET followers = GREATEST(0, followers - 1) WHERE handle = ?",
        [targetHandle]
      );
      return NextResponse.json({ ok: true, following: false });
    }

    await pool.execute(
      "INSERT INTO developer_follows (follower_handle, target_handle) VALUES (?, ?)",
      [sessionHandle, targetHandle]
    );
    await pool.execute(
      "UPDATE developers SET followers = followers + 1 WHERE handle = ?",
      [targetHandle]
    );
    return NextResponse.json({ ok: true, following: true });
  } catch (err) {
    console.error("[POST /api/devs/[handle]/follow] MySQL error:", err);
    return NextResponse.json({ error: "Failed to toggle follow." }, { status: 500 });
  }
}
