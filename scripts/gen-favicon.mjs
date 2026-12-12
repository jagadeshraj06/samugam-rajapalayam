#!/usr/bin/env node
/**
 * Build favicon.ico + app icons from public/community-emblem.jpg
 * (center-crop to square first — wide JPEG squashes badly at 16–32px).
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import toIco from "to-ico";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcJpg = path.join(root, "public/community-emblem.jpg");
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "samugam-favicon-"));
const squareJpg = path.join(tmpDir, "square.jpg");

function sips(args) {
  execSync(`sips ${args}`, { stdio: "pipe" });
}

function readSize(file) {
  const out = execSync(`sips -g pixelWidth -g pixelHeight "${file}"`, {
    encoding: "utf8",
  });
  const w = Number(out.match(/pixelWidth: (\d+)/)?.[1]);
  const h = Number(out.match(/pixelHeight: (\d+)/)?.[1]);
  if (!w || !h) throw new Error(`Could not read image size: ${file}`);
  return { w, h };
}

fs.copyFileSync(srcJpg, squareJpg);
const { w, h } = readSize(squareJpg);
const side = Math.min(w, h);
sips(`-c ${side} ${side} "${squareJpg}"`);

function pngAt(size, outPath) {
  sips(
    `-s format png -z ${size} ${size} "${squareJpg}" --out "${outPath}"`
  );
}

const icoSizes = [16, 32, 48];
const pngPaths = icoSizes.map((size) => {
  const p = path.join(tmpDir, `icon-${size}.png`);
  pngAt(size, p);
  return p;
});

const ico = await toIco(pngPaths.map((p) => fs.readFileSync(p)));

fs.writeFileSync(path.join(root, "src/app/favicon.ico"), ico);
pngAt(96, path.join(root, "src/app/icon.png"));
pngAt(180, path.join(root, "src/app/apple-icon.png"));

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log("Favicons written (square-cropped emblem).");