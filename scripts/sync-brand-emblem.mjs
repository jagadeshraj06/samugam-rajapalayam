#!/usr/bin/env node
/**
 * Canonical community logo: src/assets/heraldic-lion-flag.jpg → square PNG for the app.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceJpg = path.join(root, "src/assets/heraldic-lion-flag.jpg");
const outPng = path.join(root, "src/assets/heraldic-lion-emblem.png");

if (!fs.existsSync(sourceJpg)) {
  throw new Error("Missing src/assets/heraldic-lion-flag.jpg (heraldic lion flag artwork)");
}

const trimmed = await sharp(sourceJpg).trim({ threshold: 12 }).toBuffer();

await sharp(trimmed)
  .resize(512, 512, {
    fit: "contain",
    background: { r: 244, g: 241, b: 234, alpha: 1 },
  })
  .png()
  .toFile(outPng);

console.log("wrote", path.relative(root, outPng));