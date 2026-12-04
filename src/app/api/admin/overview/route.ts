import { connection, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { fetchAllData, isDatabaseConfigured } from "@/lib/db";

export async function GET() {
  await connection();
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 503 });
  }

  const data = await fetchAllData(null);
  const totalUpvotes = data.games.reduce((s, g) => s + g.upvotes, 0);
  const totalPlays = data.games.reduce((s, g) => s + (g.plays ?? 0), 0);
  const totalComments = data.games.reduce((s, g) => s + g.comments.length, 0);

  return NextResponse.json({
    stats: {
      developers: data.developers.length,
      games: data.games.length,
      jams: data.jams.length,
      upvotes: totalUpvotes,
      plays: totalPlays,
      comments: totalComments,
    },
    games: data.games,
    developers: data.developers,
    jams: data.jams,
  });
}
