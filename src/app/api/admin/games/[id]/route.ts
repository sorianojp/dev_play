import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  await ensureDatabaseReady();
  const pool = getPool();
  const { id } = await context.params;
  const { featured } = (await request.json()) as { featured?: boolean };

  await pool.execute("UPDATE games SET featured = ? WHERE id = ?", [
    featured ? 1 : 0,
    id,
  ]);

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  await ensureDatabaseReady();
  const pool = getPool();
  const { id } = await context.params;
  await pool.execute("DELETE FROM games WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
