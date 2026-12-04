import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import type { Role } from "@/generated/prisma/client";
import { can, hasMinRole, type Permission } from "@/lib/roles";
import {
  LOCAL_ADMIN_USER,
  type SessionUser,
} from "@/lib/auth-shared";
import { isUnlockTokenValid, UNLOCK_COOKIE } from "@/lib/unlock";

export type { SessionUser } from "@/lib/auth-shared";
export { initials, LOCAL_ADMIN_USER } from "@/lib/auth-shared";

export async function isAppUnlocked(): Promise<boolean> {
  await connection();
  const jar = await cookies();
  return isUnlockTokenValid(jar.get(UNLOCK_COOKIE)?.value);
}

/**
 * Reads the unlock session. Keep callers behind a Suspense boundary
 * when Cache Components is enabled.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (await isAppUnlocked()) {
    return LOCAL_ADMIN_USER;
  }
  return null;
});

export const requireUser = cache(async (): Promise<SessionUser> => {
  const user = await getSessionUser();
  if (!user) {
    redirect("/unlock");
  }
  return user;
});

export async function requirePermission(
  permission: Permission
): Promise<SessionUser> {
  const user = await requireUser();
  if (!can(user.role as Role, permission)) {
    throw new Error("You do not have permission to do that.");
  }
  return user;
}

export async function requireMinRole(role: Role): Promise<SessionUser> {
  const user = await requireUser();
  if (!hasMinRole(user.role as Role, role)) {
    throw new Error("You do not have permission to do that.");
  }
  return user;
}
