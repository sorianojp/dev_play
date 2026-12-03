import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import { getMimeType, resolveSafeUploadPath } from "@/lib/uploads";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: segments } = await context.params;
    const targetPath = resolveSafeUploadPath(segments);
    if (!targetPath) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const stat = await fs.stat(targetPath).catch(() => null);
    if (!stat || !stat.isFile()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const data = await fs.readFile(targetPath);
    return new NextResponse(data, {
      status: 200,
      headers: {
        "Content-Type": getMimeType(targetPath),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
