import { connection, NextRequest, NextResponse } from "next/server";
import { fetchAllData, isDatabaseConfigured } from "@/lib/db";

export async function GET(request: NextRequest) {
  await connection();
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  try {
    const actor = request.nextUrl.searchParams.get("actor");
    const data = await fetchAllData(actor);
    return NextResponse.json({ mode: "mysql", ...data });
  } catch (err) {
    console.error("[GET /api/bootstrap] MySQL error:", err);
    return NextResponse.json(
      { mode: "local", error: "Database connection failed; using local fallback." },
      { status: 500 }
    );
  }
}
