import type { Metadata } from "next";
import { RowDataPacket } from "mysql2/promise";
import { ensureDatabaseReady, getPool, isDatabaseConfigured } from "@/lib/db";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  if (!isDatabaseConfigured()) {
    return {
      title: `${slug} | DevPlay`,
    };
  }

  try {
    await ensureDatabaseReady();
    const pool = getPool();
    const [rows] = await pool.execute<RowDataPacket[]>(
      "SELECT title, tagline, cover_url, genre FROM games WHERE slug = ? LIMIT 1",
      [slug]
    );
    const game = rows[0];
    if (!game) {
      return { title: "Game Not Found | DevPlay" };
    }

    const title = `${game.title} | DevPlay`;
    const description = String(game.tagline || "Play indie games on DevPlay.");
    const rawCover = String(game.cover_url || "");
    const ogImage =
      rawCover && !rawCover.startsWith("data:")
        ? rawCover.startsWith("http")
          ? rawCover
          : `https://devplay.mycampus.ph${rawCover}`
        : undefined;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        url: `https://devplay.mycampus.ph/games/${slug}`,
        siteName: "DevPlay",
        type: "website",
        images: ogImage ? [{ url: ogImage, width: 1280, height: 720 }] : undefined,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: ogImage ? [ogImage] : undefined,
      },
    };
  } catch {
    return { title: "DevPlay" };
  }
}

export default function GameLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
