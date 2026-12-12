#!/usr/bin/env node
/**
 * Static favicons in public/ — avoid Next app/icon processing (caused broken tab icons).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import toIco from "to-ico";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const squarePng = path.join(root, "src/assets/heraldic-lion-emblem.png");
if (!fs.existsSync(squarePng)) {
  throw new Error(
    "Missing src/assets/heraldic-lion-emblem.png — run: npm run brand:icons"
  );
}

/** Matches app --cream so PWA splash / maskable icons are not letterboxed black. */
const CREAM = { r: 244, g: 241, b: 234, alpha: 1 };

async function writeIcon(size, outPath) {
  await sharp(squarePng)
    .resize(size, size, { fit: "contain", background: CREAM })
    .png()
    .toFile(outPath);
}

/** Maskable safe zone ~80% — flag fills center so Android standalone splash is not a tiny strip. */
async function writeMaskableIcon(size, outPath) {
  const inner = Math.round(size * 0.8);
  const emblem = await sharp(squarePng)
    .resize(inner, inner, { fit: "contain", background: CREAM })
    .png()
    .toBuffer();
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: CREAM,
    },
  })
    .composite([{ input: emblem, gravity: "center" }])
    .png()
    .toFile(outPath);
}

const publicDir = path.join(root, "public");
await writeIcon(32, path.join(publicDir, "favicon-32.png"));
await writeIcon(48, path.join(publicDir, "favicon-48.png"));
const iconsDir = path.join(publicDir, "icons");
fs.mkdirSync(iconsDir, { recursive: true });
await writeIcon(180, path.join(iconsDir, "app-icon-180.png"));
await writeIcon(512, path.join(iconsDir, "app-icon-512.png"));
await writeMaskableIcon(512, path.join(iconsDir, "app-icon-512-maskable.png"));
fs.copyFileSync(
  path.join(iconsDir, "app-icon-180.png"),
  path.join(publicDir, "apple-touch-icon.png")
);

const png32 = fs.readFileSync(path.join(publicDir, "favicon-32.png"));
const png48 = fs.readFileSync(path.join(publicDir, "favicon-48.png"));
const ico = await toIco([png32, png48]);
fs.writeFileSync(path.join(publicDir, "favicon.ico"), ico);

console.log("favicons + public/icons/app-icon-*.png");