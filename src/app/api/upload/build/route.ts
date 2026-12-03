import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import path from "path";
import fs from "fs/promises";
import AdmZip from "adm-zip";
import { getSessionHandle } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import {
  ensureUploadsDir,
  getMimeType,
  isSpacesConfigured,
  uploadObjectToSpaces,
} from "@/lib/uploads";

const MAX_ZIP_BYTES = 50 * 1024 * 1024; // 50MB
const MAX_FILES = 600;
const MAX_UNCOMPRESSED_BYTES = 120 * 1024 * 1024; // 120MB

export async function POST(request: NextRequest) {
  try {
    if (isDatabaseConfigured()) {
      const sessionHandle = await getSessionHandle();
      if (!sessionHandle) {
        return NextResponse.json(
          { error: "Please sign in to upload an HTML5 build." },
          { status: 401 }
        );
      }
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No ZIP file provided." }, { status: 400 });
    }

    if (!file.name.toLowerCase().endsWith(".zip")) {
      return NextResponse.json(
        { error: "Please upload a .zip archive containing index.html." },
        { status: 400 }
      );
    }

    if (file.size > MAX_ZIP_BYTES) {
      return NextResponse.json(
        { error: "ZIP archive must be 50MB or smaller." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const zip = new AdmZip(buffer);
    const entries = zip.getEntries();

    if (entries.length === 0 || entries.length > MAX_FILES) {
      return NextResponse.json(
        { error: `Archive must contain between 1 and ${MAX_FILES} files.` },
        { status: 400 }
      );
    }

    let totalUncompressed = 0;
    const validEntries = entries.filter((entry) => {
      if (entry.isDirectory) return false;
      const name = entry.entryName;
      if (name.startsWith("__MACOSX/") || name.endsWith(".DS_Store")) return false;
      return true;
    });

    for (const entry of validEntries) {
      totalUncompressed += entry.header.size;
      if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
        return NextResponse.json(
          { error: "Extracted build exceeds 120MB limit." },
          { status: 400 }
        );
      }
    }

    const indexCandidates = validEntries
      .filter((e) => path.posix.basename(e.entryName).toLowerCase() === "index.html")
      .sort((a, b) => a.entryName.split("/").length - b.entryName.split("/").length);

    if (indexCandidates.length === 0) {
      return NextResponse.json(
        { error: "No index.html found inside the ZIP archive." },
        { status: 400 }
      );
    }

    const buildId = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
    const bestIndex = path.posix
      .normalize(indexCandidates[0].entryName.replace(/\\/g, "/"))
      .replace(/^(\.\.\/)+/, "")
      .replace(/^\/+/, "");

    const normalizedFiles = validEntries
      .map((entry) => {
        const normalized = path.posix
          .normalize(entry.entryName.replace(/\\/g, "/"))
          .replace(/^(\.\.\/)+/, "")
          .replace(/^\/+/, "");
        if (!normalized || normalized.includes("..")) return null;
        return { normalized, data: entry.getData() };
      })
      .filter((item): item is { normalized: string; data: Buffer } => item !== null);

    if (isSpacesConfigured()) {
      let indexPublicUrl = "";
      const batchSize = 10;
      for (let i = 0; i < normalizedFiles.length; i += batchSize) {
        const batch = normalizedFiles.slice(i, i + batchSize);
        const urls = await Promise.all(
          batch.map((item) =>
            uploadObjectToSpaces(
              `builds/${buildId}/${item.normalized}`,
              item.data,
              getMimeType(item.normalized)
            )
          )
        );
        batch.forEach((item, idx) => {
          if (item.normalized === bestIndex) {
            indexPublicUrl = urls[idx];
          }
        });
      }

      return NextResponse.json(
        {
          embedUrl: indexPublicUrl,
          filesExtracted: normalizedFiles.length,
          storage: "spaces",
        },
        { status: 201 }
      );
    }

    const buildDir = await ensureUploadsDir("builds", buildId);
    for (const item of normalizedFiles) {
      const destPath = path.resolve(buildDir, item.normalized);
      if (!destPath.startsWith(buildDir + path.sep)) continue;
      await fs.mkdir(path.dirname(destPath), { recursive: true });
      await fs.writeFile(destPath, item.data);
    }

    return NextResponse.json(
      {
        embedUrl: `/uploads/builds/${buildId}/${bestIndex}`,
        filesExtracted: normalizedFiles.length,
        storage: "local",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/upload/build] Error:", err);
    return NextResponse.json(
      { error: "Failed to unpack HTML5 build. Make sure it is a valid .zip file." },
      { status: 500 }
    );
  }
}
