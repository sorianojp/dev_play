import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const { id } = await context.params;
    await pool.execute("UPDATE games SET plays = plays + 1 WHERE id = ?", [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[POST /api/games/[id]/play] MySQL error:", err);
    return NextResponse.json({ error: "Failed to record play." }, { status: 500 });
  }
}
