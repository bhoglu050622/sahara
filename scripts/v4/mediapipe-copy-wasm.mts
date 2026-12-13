import fs from "node:fs";
import path from "node:path";

const src = path.join(process.cwd(), "node_modules/@mediapipe/tasks-vision/wasm");
const dest = path.join(process.cwd(), "public/v4-media/mediapipe/wasm");

fs.mkdirSync(dest, { recursive: true });
for (const name of fs.readdirSync(src)) {
  fs.copyFileSync(path.join(src, name), path.join(dest, name));
}
console.log(`Copied MediaPipe wasm to ${dest}`);