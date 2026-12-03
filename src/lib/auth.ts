import crypto from "crypto";
import { cookies } from "next/headers";
import { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";

const SESSION_COOKIE = "devplay_session";
const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hexHash] = stored.split(":");
  if (!salt || !hexHash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(handle: string): Promise<void> {
  await ensureDatabaseReady();
  const pool = getPool();

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const mysqlExpires = expiresAt.toISOString().slice(0, 19).replace("T", " ");

  await pool.execute(
    "INSERT INTO auth_sessions (token_hash, handle, expires_at) VALUES (?, ?, ?)",
    [tokenHash, handle, mysqlExpires]
  );

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function getSessionHandle(): Promise<string | null> {
  if (!isDatabaseConfigured()) return null;
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  await ensureDatabaseReady();
  const pool = getPool();
  const tokenHash = hashToken(rawToken);

  const [rows] = await pool.execute<RowDataPacket[]>(
    "SELECT handle FROM auth_sessions WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP() LIMIT 1",
    [tokenHash]
  );

  return rows[0]?.handle ? String(rows[0].handle) : null;
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;

  if (rawToken && isDatabaseConfigured()) {
    await ensureDatabaseReady();
    const pool = getPool();
    await pool.execute("DELETE FROM auth_sessions WHERE token_hash = ?", [
      hashToken(rawToken),
    ]);
  }

  cookieStore.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
