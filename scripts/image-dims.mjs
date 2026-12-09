// Records the pixel size of every image in public/, so <img> tags can carry width and
// height. Browsers then reserve the right space before the image loads (no layout jumps).
// Runs before every build (npm "prebuild").
import { readdir, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import sharp from "sharp";

const root = join(process.cwd(), "public");
const out = join(process.cwd(), "src/lib/image-dims.json");
const exts = /\.(png|jpe?g|webp|gif|avif)$/i;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(entries.map((e) => (e.isDirectory() ? walk(join(dir, e.name)) : exts.test(e.name) ? [join(dir, e.name)] : [])));
  return files.flat();
}

const dims = {};
for (const file of (await walk(root)).sort()) {
  try {
    const m = await sharp(file).metadata();
    if (m.width && m.height) dims["/" + relative(root, file).split(sep).join("/")] = [m.width, m.pageHeight ?? m.height];
  } catch {
    /* skip unreadable files */
  }
}
await writeFile(out, JSON.stringify(dims, null, 1) + "\n");
console.log(`image-dims: ${Object.keys(dims).length} images`);
