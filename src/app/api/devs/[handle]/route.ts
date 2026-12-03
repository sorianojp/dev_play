import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionHandle } from "@/lib/auth";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ handle: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  try {
    const { handle } = await context.params;
    const sessionHandle = await getSessionHandle();
    if (!sessionHandle || sessionHandle !== handle) {
      return NextResponse.json(
        { error: "You can only edit your own profile." },
        { status: 403 }
      );
    }

    await ensureDatabaseReady();
    const pool = getPool();
    const body = (await request.json()) as {
      name?: string;
      tagline?: string;
      bio?: string;
      location?: string;
      website?: string;
      github?: string;
      itchUrl?: string;
    };

    await pool.execute(
      `UPDATE developers
       SET name = COALESCE(?, name),
           tagline = COALESCE(?, tagline),
           bio = COALESCE(?, bio),
           location = COALESCE(?, location),
           website = ?,
           github = ?,
           itch_url = ?
       WHERE handle = ?`,
      [
        body.name ?? null,
        body.tagline ?? null,
        body.bio ?? null,
        body.location ?? null,
        body.website ?? null,
        body.github ?? null,
        body.itchUrl ?? null,
        handle,
      ]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[PATCH /api/devs/[handle]] MySQL error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
