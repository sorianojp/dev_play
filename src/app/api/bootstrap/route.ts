import { connection, NextResponse } from "next/server";
import { fetchAllData, isDatabaseConfigured } from "@/lib/db";
import { getSessionHandle } from "@/lib/auth";

export async function GET() {
  await connection();
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ mode: "local" });
  }

  try {
    const sessionHandle = await getSessionHandle();
    const data = await fetchAllData(sessionHandle);
    return NextResponse.json({
      mode: "mysql",
      currentUserHandle: sessionHandle,
      ...data,
    });
  } catch (err) {
    console.error("[GET /api/bootstrap] MySQL error:", err);
    return NextResponse.json(
      { mode: "local", error: "Database connection failed; using local fallback." },
      { status: 500 }
    );
  }
}
