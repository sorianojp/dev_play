import path from "path";
import fs from "fs/promises";

export function getUploadsRoot(): string {
  if (process.env.UPLOADS_DIR && process.env.UPLOADS_DIR.trim()) {
    return path.resolve(process.env.UPLOADS_DIR.trim());
  }
  if (process.env.NODE_ENV === "production") {
    return "/var/www/devplay-uploads";
  }
  return path.resolve(process.cwd(), ".devplay-uploads");
}

export async function ensureUploadsDir(...segments: string[]): Promise<string> {
  const dir = path.join(/*turbopackIgnore: true*/ getUploadsRoot(), ...segments);
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

export function resolveSafeUploadPath(segments: string[]): string | null {
  const root = getUploadsRoot();
  const joined = path.resolve(/*turbopackIgnore: true*/ root, ...segments);
  if (joined === root || !joined.startsWith(root + path.sep)) {
    return null;
  }
  return joined;
}

const MIME_MAP: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".pck": "application/octet-stream",
  ".data": "application/octet-stream",
};

export function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_MAP[ext] ?? "application/octet-stream";
}
