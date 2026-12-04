import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import path from "path";
import os from "os";
import fs from "fs/promises";
import { createWriteStream } from "fs";
import { getSessionHandle } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import {
  ensureUploadsDir,
  isSpacesConfigured,
  uploadFileToSpaces,
} from "@/lib/uploads";

const MAX_BYTES = 1024 * 1024 * 1024; // 1 GB
const ALLOWED_EXTS = new Set([
  ".apk",
  ".zip",
  ".exe",
  ".dmg",
  ".appimage",
  ".msi",
  ".gz",
  ".7z",
]);

async function streamToFile(
  body: ReadableStream<Uint8Array>,
  destPath: string,
  maxBytes: number
): Promise<number> {
  const reader = body.getReader();
  const out = createWriteStream(destPath);
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        out.destroy();
        throw new Error("FILE_TOO_LARGE");
      }
      if (!out.write(value)) {
        await new Promise<void>((resolve, reject) => {
          const onDrain = () => {
            out.off("error", onErr);
            resolve();
          };
          const onErr = (e: Error) => {
            out.off("drain", onDrain);
            reject(e);
          };
          out.once("drain", onDrain);
          out.once("error", onErr);
        });
      }
    }
    await new Promise<void>((resolve, reject) => {
      out.end(() => resolve());
      out.once("error", reject);
    });
    return total;
  } catch (err) {
    out.destroy();
    throw err;
  }
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request.headers);
  const rl = checkRateLimit(`dl-upload:${ip}`, 10, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many uploads. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const id = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  const tmpFile = path.join(os.tmpdir(), `devplay-dl-${id}`);

  try {
    if (isDatabaseConfigured()) {
      const sessionHandle = await getSessionHandle();
      if (!sessionHandle) {
        return NextResponse.json(
          { error: "Please sign in to upload a downloadable build." },
          { status: 401 }
        );
      }
    }

    const rawName = decodeURIComponent(
      request.headers.get("x-file-name") || "game-build.zip"
    );
    const safeBase = path.basename(rawName).replace(/[^a-zA-Z0-9._-]/g, "_");
    const ext = path.extname(safeBase).toLowerCase();

    if (!ALLOWED_EXTS.has(ext)) {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Upload .apk, .zip, .exe, .dmg, .AppImage, .msi, .tar.gz, or .7z.",
        },
        { status: 400 }
      );
    }

    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_BYTES) {
      return NextResponse.json(
        { error: "Downloadable build must be 1GB or smaller." },
        { status: 413 }
      );
    }

    if (!request.body) {
      return NextResponse.json({ error: "Empty upload body." }, { status: 400 });
    }

    const sizeBytes = await streamToFile(request.body, tmpFile, MAX_BYTES);
    const storedName = `${id}-${safeBase}`;

    if (isSpacesConfigured()) {
      const url = await uploadFileToSpaces(
        `downloads/${storedName}`,
        tmpFile,
        "application/octet-stream"
      );
      return NextResponse.json(
        {
          downloadUrl: url,
          downloadLabel: `${safeBase} (${(sizeBytes / (1024 * 1024)).toFixed(1)} MB)`,
        },
        { status: 201 }
      );
    }

    const dir = await ensureUploadsDir("downloads");
    await fs.copyFile(tmpFile, path.join(dir, storedName));
    return NextResponse.json(
      {
        downloadUrl: `/uploads/downloads/${storedName}`,
        downloadLabel: `${safeBase} (${(sizeBytes / (1024 * 1024)).toFixed(1)} MB)`,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof Error && err.message === "FILE_TOO_LARGE") {
      return NextResponse.json(
        { error: "Downloadable build must be 1GB or smaller." },
        { status: 413 }
      );
    }
    console.error("[POST /api/upload/download] Error:", err);
    return NextResponse.json(
      { error: "Failed to upload downloadable build." },
      { status: 500 }
    );
  } finally {
    await fs.rm(tmpFile, { force: true }).catch(() => {});
  }
}
