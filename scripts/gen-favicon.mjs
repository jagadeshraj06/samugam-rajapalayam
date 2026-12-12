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
const squarePng = path.join(root, "src/assets/samugam-emblem.png");
if (!fs.existsSync(squarePng)) {
  throw new Error("Missing src/assets/samugam-emblem.png — run emblem setup first");
}

async function writePng(size, outPath) {
  await sharp(squarePng)
    .resize(size, size, { fit: "contain", background: "#ffffff" })
    .png()
    .toFile(outPath);
}

const publicDir = path.join(root, "public");
await writePng(32, path.join(publicDir, "favicon-32.png"));
await writePng(48, path.join(publicDir, "favicon-48.png"));
const iconsDir = path.join(publicDir, "icons");
fs.mkdirSync(iconsDir, { recursive: true });
await writePng(180, path.join(iconsDir, "app-icon-180.png"));
await writePng(512, path.join(iconsDir, "app-icon-512.png"));
fs.copyFileSync(path.join(iconsDir, "app-icon-180.png"), path.join(publicDir, "apple-touch-icon.png"));
fs.copyFileSync(path.join(iconsDir, "app-icon-512.png"), path.join(publicDir, "community-emblem-512.png"));

const png32 = fs.readFileSync(path.join(publicDir, "favicon-32.png"));
const png48 = fs.readFileSync(path.join(publicDir, "favicon-48.png"));
const ico = await toIco([png32, png48]);
fs.writeFileSync(path.join(publicDir, "favicon.ico"), ico);

console.log("favicons + public/icons/app-icon-*.png");