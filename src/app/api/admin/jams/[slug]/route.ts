import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  await ensureDatabaseReady();
  const pool = getPool();
  const { slug } = await context.params;
  await pool.execute("DELETE FROM jams WHERE slug = ?", [slug]);
  return NextResponse.json({ ok: true });
}
