import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseReady, getPool, isDatabaseConfigured, parseJsonArray } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { Developer } from "@/types/playforge";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`login:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many sign-in attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  try {
    await ensureDatabaseReady();
    const pool = getPool();

    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const [rows] = await pool.execute<RowDataPacket[]>(
      `SELECT a.handle, a.password_hash, d.*
       FROM auth_accounts a
       JOIN developers d ON d.handle = a.handle
       WHERE a.email = ?
       LIMIT 1`,
      [email]
    );

    const row = rows[0];
    if (!row || !verifyPassword(password, String(row.password_hash))) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    await createSession(String(row.handle));

    const developer: Developer = {
      handle: row.handle,
      name: row.name,
      tagline: row.tagline,
      bio: row.bio,
      avatarColor: row.avatar_color,
      avatarInitials: row.avatar_initials,
      location: row.location,
      website: row.website ?? undefined,
      github: row.github ?? undefined,
      itchUrl: row.itch_url ?? undefined,
      badges: parseJsonArray<string>(row.badges_json),
      followers: Number(row.followers ?? 0),
      joinedAt: row.joined_at,
    };

    return NextResponse.json({ ok: true, developer });
  } catch (err) {
    console.error("[POST /api/auth/login] Error:", err);
    return NextResponse.json(
      { error: "Failed to sign in." },
      { status: 500 }
    );
  }
}
