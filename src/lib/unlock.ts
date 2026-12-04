import { createHmac, timingSafeEqual } from "node:crypto";

export const UNLOCK_COOKIE = "samugam_unlocked";

/** 30 days */
const TTL_SECONDS = 60 * 60 * 24 * 30;

function getPassword(): string {
  const password = process.env.APP_ACCESS_PASSWORD;
  if (!password) {
    throw new Error("APP_ACCESS_PASSWORD is not set");
  }
  return password;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createUnlockToken(): string {
  const expiresAt = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const payload = `v1.${expiresAt}`;
  return `${payload}.${sign(payload, getPassword())}`;
}

export function isUnlockTokenValid(token: string | undefined | null): boolean {
  if (!token) return false;
  const password = process.env.APP_ACCESS_PASSWORD;
  if (!password) return false;

  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [version, expiresRaw, signature] = parts;
  if (version !== "v1" || !expiresRaw || !signature) return false;

  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt * 1000 < Date.now()) {
    return false;
  }

  const payload = `${version}.${expiresRaw}`;
  const expected = sign(payload, password);
  try {
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function checkAppPassword(input: string): boolean {
  const password = process.env.APP_ACCESS_PASSWORD;
  if (!password) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(password);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function unlockCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: TTL_SECONDS,
  };
}
