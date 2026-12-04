import { NextRequest, NextResponse } from "next/server";
import { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";
import { getSessionHandle, hashPassword, verifyPassword } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`pw:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Password changes require database mode." },
      { status: 503 }
    );
  }

  try {
    const sessionHandle = await getSessionHandle();
    if (!sessionHandle) {
      return NextResponse.json(
        { error: "Please sign in first." },
        { status: 401 }
      );
    }

    const { currentPassword, newPassword } = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: "Current and new password are required." },
        { status: 400 }
      );
    }
    if (newPassword.length < 8) {
      return NextResponse.json(
        { error: "New password must be at least 8 characters." },
        { status: 400 }
      );
    }

    await ensureDatabaseReady();
    const pool = getPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT password_hash FROM auth_accounts WHERE handle = ? LIMIT 1",
      [sessionHandle]
    );
    const row = rows[0];
    if (!row || !verifyPassword(currentPassword, String(row.password_hash))) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401 }
      );
    }

    await pool.execute(
      "UPDATE auth_accounts SET password_hash = ? WHERE handle = ?",
      [hashPassword(newPassword), sessionHandle]
    );

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[POST /api/auth/password] Error:", err);
    return NextResponse.json(
      { error: "Failed to change password." },
      { status: 500 }
    );
  }
}
