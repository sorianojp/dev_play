import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  await ensureDatabaseReady();
  const pool = getPool();

  const body = (await request.json()) as {
    title?: string;
    theme?: string;
    description?: string;
    startsAt?: string;
    endsAt?: string;
    status?: "Active" | "Upcoming" | "Ended";
  };

  if (!body.title?.trim() || !body.description?.trim()) {
    return NextResponse.json(
      { error: "Title and description are required." },
      { status: 400 }
    );
  }

  const slug = slugify(body.title) || `jam-${Date.now()}`;
  const now = new Date().toISOString();

  await pool.execute(
    `INSERT INTO jams (slug, title, theme, description, starts_at, ends_at, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       theme = VALUES(theme),
       description = VALUES(description),
       starts_at = VALUES(starts_at),
       ends_at = VALUES(ends_at),
       status = VALUES(status)`,
    [
      slug,
      body.title.trim(),
      body.theme?.trim() || "Open Theme",
      body.description.trim(),
      body.startsAt?.trim() || now.slice(0, 10),
      body.endsAt?.trim() || now.slice(0, 10),
      body.status ?? "Active",
      now,
    ]
  );

  return NextResponse.json({ ok: true, slug }, { status: 201 });
}
