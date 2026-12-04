import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import path from "path";
import os from "os";
import fs from "fs/promises";
import { createWriteStream } from "fs";
import { execFile } from "child_process";
import { promisify } from "util";
import { getSessionHandle } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/db";
import {
  ensureUploadsDir,
  getMimeType,
  isSpacesConfigured,
  uploadFileToSpaces,
} from "@/lib/uploads";

const execFileAsync = promisify(execFile);

const MAX_ZIP_BYTES = 1024 * 1024 * 1024; // 1 GB
const MAX_FILES = 10000;
const MAX_UNCOMPRESSED_BYTES = 2 * 1024 * 1024 * 1024; // 2 GB

async function streamRequestToFile(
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

async function walkFiles(dir: string, baseDir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (
      entry.name === "__MACOSX" ||
      entry.name === ".DS_Store" ||
      entry.name === "node_modules" ||
      entry.name === ".git"
    ) {
      continue;
    }
    if (entry.isDirectory()) {
      results.push(...(await walkFiles(full, baseDir)));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, full).split(path.sep).join("/");
      results.push(rel);
    }
  }
  return results;
}

export async function POST(request: NextRequest) {
  const buildId = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
  const tmpDir = path.join(os.tmpdir(), `devplay-build-${buildId}`);
  const tmpZip = path.join(tmpDir, "upload.zip");
  const extractDir = path.join(tmpDir, "extracted");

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

    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_ZIP_BYTES) {
      return NextResponse.json(
        { error: "ZIP archive must be 1GB or smaller." },
        { status: 413 }
      );
    }

    const fileName = decodeURIComponent(
      request.headers.get("x-file-name") || "build.zip"
    );
    if (!fileName.toLowerCase().endsWith(".zip")) {
      return NextResponse.json(
        { error: "Please upload a .zip archive containing index.html." },
        { status: 400 }
      );
    }

    if (!request.body) {
      return NextResponse.json({ error: "Empty upload body." }, { status: 400 });
    }

    await fs.mkdir(extractDir, { recursive: true });

    try {
      await streamRequestToFile(request.body, tmpZip, MAX_ZIP_BYTES);
    } catch (err) {
      if (err instanceof Error && err.message === "FILE_TOO_LARGE") {
        return NextResponse.json(
          { error: "ZIP archive must be 1GB or smaller." },
          { status: 413 }
        );
      }
      throw err;
    }

    // Inspect archive entries before extracting (Zip-Slip protection)
    const { stdout: listOut } = await execFileAsync("unzip", ["-Z1", tmpZip], {
      maxBuffer: 16 * 1024 * 1024,
    });
    const entryLines = listOut
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (entryLines.length === 0 || entryLines.length > MAX_FILES) {
      return NextResponse.json(
        { error: `Archive must contain between 1 and ${MAX_FILES} files.` },
        { status: 400 }
      );
    }

    for (const entry of entryLines) {
      if (
        entry.startsWith("/") ||
        entry.startsWith("\\") ||
        entry.includes("..")
      ) {
        return NextResponse.json(
          { error: "Archive contains unsafe file paths." },
          { status: 400 }
        );
      }
    }

    // Extract safely to temp directory
    await execFileAsync("unzip", ["-qq", "-o", tmpZip, "-d", extractDir], {
      maxBuffer: 16 * 1024 * 1024,
    });

    const relFiles = await walkFiles(extractDir, extractDir);
    if (relFiles.length === 0) {
      return NextResponse.json(
        { error: "No files found inside the ZIP archive." },
        { status: 400 }
      );
    }

    let totalUncompressed = 0;
    for (const rel of relFiles) {
      const st = await fs.stat(path.join(extractDir, rel));
      totalUncompressed += st.size;
      if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
        return NextResponse.json(
          { error: "Extracted build exceeds 2GB limit." },
          { status: 400 }
        );
      }
    }

    // Prefer production build folders (dist/index.html, build/index.html, out/index.html)
    // over a Vite/React source root index.html when someone zips their whole repo.
    const indexCandidates = relFiles
      .filter((rel) => path.posix.basename(rel).toLowerCase() === "index.html")
      .sort((a, b) => {
        const isBuildDir = (p: string) =>
          /(^|\/)(dist|build|out|web)\/index\.html$/i.test(p) ? 0 : 1;
        const diff = isBuildDir(a) - isBuildDir(b);
        if (diff !== 0) return diff;
        return a.split("/").length - b.split("/").length;
      });

    const anyHtmlCandidates = relFiles
      .filter((rel) => rel.toLowerCase().endsWith(".html"))
      .sort((a, b) => a.split("/").length - b.split("/").length);

    const bestIndex = indexCandidates[0] ?? anyHtmlCandidates[0];
    if (!bestIndex) {
      return NextResponse.json(
        {
          error:
            "No index.html (or .html) found in this ZIP. Export your game for Web / HTML5 before zipping.",
        },
        { status: 400 }
      );
    }

    // Rewrite root-absolute src="/..." and href="/..." in the entry HTML to relative "./..."
    // so Vite/Webpack builds work cleanly inside subfolder URLs.
    const bestIndexFullPath = path.join(extractDir, bestIndex);
    const rawHtml = await fs.readFile(bestIndexFullPath, "utf8");
    const fixedHtml = rawHtml.replace(
      /\b(src|href)="\/([^/"][^"]*)"/g,
      '$1="./$2"'
    );
    if (fixedHtml !== rawHtml) {
      await fs.writeFile(bestIndexFullPath, fixedHtml, "utf8");
    }

    // Only upload files inside the entry HTML's directory (skips source files outside dist/)
    const entryDirPrefix = path.posix.dirname(bestIndex);
    const filesToPublish =
      entryDirPrefix && entryDirPrefix !== "."
        ? relFiles.filter(
            (rel) => rel === bestIndex || rel.startsWith(`${entryDirPrefix}/`)
          )
        : relFiles;

    if (isSpacesConfigured()) {
      let indexPublicUrl = "";
      const batchSize = 8;
      for (let i = 0; i < filesToPublish.length; i += batchSize) {
        const batch = filesToPublish.slice(i, i + batchSize);
        const urls = await Promise.all(
          batch.map((rel) =>
            uploadFileToSpaces(
              `builds/${buildId}/${rel}`,
              path.join(extractDir, rel),
              getMimeType(rel)
            )
          )
        );
        batch.forEach((rel, idx) => {
          if (rel === bestIndex) {
            indexPublicUrl = urls[idx];
          }
        });
      }

      return NextResponse.json(
        {
          embedUrl: indexPublicUrl,
          filesExtracted: filesToPublish.length,
          storage: "spaces",
        },
        { status: 201 }
      );
    }

    const destBuildDir = await ensureUploadsDir("builds", buildId);
    for (const rel of filesToPublish) {
      const src = path.join(extractDir, rel);
      const dest = path.resolve(destBuildDir, rel);
      if (!dest.startsWith(destBuildDir + path.sep)) continue;
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.copyFile(src, dest);
    }

    return NextResponse.json(
      {
        embedUrl: `/uploads/builds/${buildId}/${bestIndex}`,
        filesExtracted: filesToPublish.length,
        storage: "local",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/upload/build] Error:", err);
    return NextResponse.json(
      {
        error:
          "Failed to unpack HTML5 build. Make sure it is a valid .zip file containing index.html.",
      },
      { status: 500 }
    );
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}
