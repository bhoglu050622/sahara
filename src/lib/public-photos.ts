import fs from "node:fs";
import path from "node:path";

const PHOTOS_DIR = path.join(process.cwd(), "public/photos");
const MANIFEST_PATH = path.join(PHOTOS_DIR, "manifest.json");

/** Server/build-time check: only serve a public photo when the file exists or manifest explicitly enables it. */
export function publicPhotoExists(filename: string): boolean {
  const onDisk = path.join(PHOTOS_DIR, filename);
  if (fs.existsSync(onDisk) && fs.statSync(onDisk).isFile()) return true;
  try {
    const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8")) as Record<string, boolean>;
    if (Object.prototype.hasOwnProperty.call(manifest, filename)) return manifest[filename] === true;
  } catch {
    /* no manifest */
  }
  return false;
}