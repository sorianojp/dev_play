import { NextRequest, NextResponse } from "next/server";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";
import { Developer } from "@/types/playforge";

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const dev = (await request.json()) as Developer;

    if (!dev?.handle || !dev?.name) {
      return NextResponse.json({ error: "handle and name are required." }, { status: 400 });
    }

    await pool.execute(
      `INSERT INTO developers
        (handle, name, tagline, bio, avatar_color, avatar_initials, location, website, github, itch_url, badges_json, followers, joined_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        dev.handle,
        dev.name,
        dev.tagline,
        dev.bio,
        dev.avatarColor,
        dev.avatarInitials,
        dev.location,
        dev.website ?? null,
        dev.github ?? null,
        dev.itchUrl ?? null,
        JSON.stringify(dev.badges ?? ["New Creator"]),
        dev.followers ?? 1,
        dev.joinedAt,
      ]
    );

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/devs] MySQL error:", err);
    return NextResponse.json({ error: "Failed to create developer." }, { status: 500 });
  }
}
