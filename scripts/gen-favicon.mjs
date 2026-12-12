#!/usr/bin/env node
/**
 * Build favicon.ico + app icons from public/community-emblem.jpg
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

function pngAt(size, outPath) {
  execSync(
    `sips -s format png -z ${size} ${size} "${srcJpg}" --out "${outPath}"`,
    { stdio: "pipe" }
  );
}

const sizes = [16, 32, 48];
const pngPaths = sizes.map((size) => {
  const p = path.join(tmpDir, `icon-${size}.png`);
  pngAt(size, p);
  return p;
});

const ico = await toIco(pngPaths.map((p) => fs.readFileSync(p)));

const targets = [
  path.join(root, "src/app/favicon.ico"),
  path.join(root, "public/favicon.ico"),
];
for (const t of targets) {
  fs.writeFileSync(t, ico);
}

pngAt(32, path.join(root, "src/app/icon.png"));
pngAt(48, path.join(root, "public/favicon.png"));
pngAt(180, path.join(root, "src/app/apple-icon.png"));

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log("Favicons written from community-emblem.jpg");