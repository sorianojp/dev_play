import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import path from "path";
import fs from "fs/promises";
import { getSessionHandle } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import {
  ensureUploadsDir,
  isSpacesConfigured,
  uploadObjectToSpaces,
} from "@/lib/uploads";

const ALLOWED_TYPES: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
  try {
    if (isDatabaseConfigured()) {
      const sessionHandle = await getSessionHandle();
      if (!sessionHandle) {
        return NextResponse.json(
          { error: "Please sign in to upload images." },
          { status: 401 }
        );
      }
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported format. Use PNG, JPG, WebP, or GIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be 5MB or smaller." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

    if (isSpacesConfigured()) {
      const url = await uploadObjectToSpaces(
        `images/${filename}`,
        buffer,
        file.type
      );
      return NextResponse.json({ url, storage: "spaces" }, { status: 201 });
    }

    const dir = await ensureUploadsDir("images");
    await fs.writeFile(path.join(dir, filename), buffer);

    return NextResponse.json(
      { url: `/uploads/images/${filename}`, storage: "local" },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/upload/image] Error:", err);
    return NextResponse.json(
      { error: "Failed to upload image." },
      { status: 500 }
    );
  }
}
