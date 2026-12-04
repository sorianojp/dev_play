import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { Developer } from "@/types/playforge";

const AVATAR_GRADIENTS = [
  "from-cyan-400 to-fuchsia-500",
  "from-emerald-400 to-teal-500",
  "from-amber-400 to-orange-500",
  "from-violet-400 to-indigo-500",
  "from-rose-400 to-pink-500",
  "from-sky-400 to-blue-600",
];

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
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
      handle?: string;
      name?: string;
      tagline?: string;
      bio?: string;
      location?: string;
    };

    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const name = body.name?.trim() ?? "";
    const cleanHandle = (body.handle ?? "")
      .toLowerCase()
      .replace(/^@/, "")
      .replace(/[^a-z0-9_]/g, "");

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }
    if (cleanHandle.length < 3) {
      return NextResponse.json(
        { error: "Handle must be at least 3 letters, numbers, or underscores." },
        { status: 400 }
      );
    }
    if (!name) {
      return NextResponse.json(
        { error: "Display name is required." },
        { status: 400 }
      );
    }

    const [existingEmail] = await pool.execute<RowDataPacket[]>(
      "SELECT handle FROM auth_accounts WHERE email = ? LIMIT 1",
      [email]
    );
    if (existingEmail.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const [existingHandle] = await pool.execute<RowDataPacket[]>(
      "SELECT handle FROM developers WHERE handle = ? LIMIT 1",
      [cleanHandle]
    );
    if (existingHandle.length > 0) {
      return NextResponse.json(
        { error: "That handle is already taken. Try another one." },
        { status: 409 }
      );
    }

    const parts = name.split(/\s+/);
    const initials = (
      (parts[0]?.[0] ?? "D") + (parts[1]?.[0] ?? parts[0]?.[1] ?? "P")
    ).toUpperCase();

    const newDev: Developer = {
      handle: cleanHandle,
      name,
      tagline: body.tagline?.trim() || "Indie game developer on DevPlay",
      bio: body.bio?.trim() || "Shipping playable experiments and indie worlds.",
      avatarColor:
        AVATAR_GRADIENTS[Math.floor(Math.random() * AVATAR_GRADIENTS.length)],
      avatarInitials: initials,
      location: body.location?.trim() || "Remote",
      joinedAt: new Date().toISOString().slice(0, 10),
      badges: ["Creator"],
      followers: 0,
    };

    const passwordHash = hashPassword(password);

    await pool.execute(
      `INSERT INTO developers
        (handle, name, tagline, bio, avatar_color, avatar_initials, location, website, github, itch_url, badges_json, followers, joined_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, NULL, NULL, ?, ?, ?)`,
      [
        newDev.handle,
        newDev.name,
        newDev.tagline,
        newDev.bio,
        newDev.avatarColor,
        newDev.avatarInitials,
        newDev.location,
        JSON.stringify(newDev.badges),
        newDev.followers,
        newDev.joinedAt,
      ]
    );

    await pool.execute(
      "INSERT INTO auth_accounts (handle, email, password_hash) VALUES (?, ?, ?)",
      [newDev.handle, email, passwordHash]
    );

    await createSession(newDev.handle);

    return NextResponse.json({ ok: true, developer: newDev }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/auth/register] Error:", err);
    return NextResponse.json(
      { error: "Failed to create account." },
      { status: 500 }
    );
  }
}
