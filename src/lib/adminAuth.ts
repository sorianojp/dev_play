import crypto from "crypto";
import { cookies } from "next/headers";

const ADMIN_COOKIE = "devplay_admin";

function getAdminSecret(): string | null {
  const s = process.env.ADMIN_SECRET?.trim();
  return s && s.length >= 6 ? s : null;
}

function signAdminToken(secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update("devplay_admin_v1")
    .digest("hex");
}

export function isAdminConfigured(): boolean {
  return getAdminSecret() !== null;
}

export function verifyAdminSecret(input: string): boolean {
  const secret = getAdminSecret();
  if (!secret || !input) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(secret);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function setAdminCookie(): Promise<void> {
  const secret = getAdminSecret();
  if (!secret) throw new Error("ADMIN_SECRET is not configured.");
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, signAdminToken(secret), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  });
}

export async function clearAdminCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const secret = getAdminSecret();
  if (!secret) return false;
  const cookieStore = await cookies();
  const val = cookieStore.get(ADMIN_COOKIE)?.value;
  if (!val) return false;
  const expected = signAdminToken(secret);
  const a = Buffer.from(val);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
