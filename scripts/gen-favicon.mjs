#!/usr/bin/env node
/**
 * Static favicons in public/ — avoid Next app/icon processing (caused broken tab icons).
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import toIco from "to-ico";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcJpg = path.join(root, "public/community-emblem.jpg");
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "samugam-favicon-"));
const squarePng = path.join(tmpDir, "square.png");

const { width, height } = await sharp(srcJpg).metadata();
const side = Math.min(width ?? 0, height ?? 0);
if (!side) throw new Error("Could not read emblem dimensions");

const left = Math.floor(((width ?? side) - side) / 2);
const top = Math.floor(((height ?? side) - side) / 2);

await sharp(srcJpg)
  .extract({ left, top, width: side, height: side })
  .png()
  .toFile(squarePng);

async function writePng(size, outPath) {
  await sharp(squarePng)
    .resize(size, size, { fit: "contain", background: "#ffffff" })
    .png()
    .toFile(outPath);
}

const publicDir = path.join(root, "public");
await writePng(32, path.join(publicDir, "favicon-32.png"));
await writePng(48, path.join(publicDir, "favicon-48.png"));
await writePng(180, path.join(publicDir, "apple-touch-icon.png"));

const png32 = fs.readFileSync(path.join(publicDir, "favicon-32.png"));
const png48 = fs.readFileSync(path.join(publicDir, "favicon-48.png"));
const ico = await toIco([png32, png48]);
fs.writeFileSync(path.join(publicDir, "favicon.ico"), ico);

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log("public/favicon-32.png, favicon-48.png, favicon.ico, apple-touch-icon.png");