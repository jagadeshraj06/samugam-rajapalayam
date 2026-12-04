"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  checkAppPassword,
  createUnlockToken,
  unlockCookieOptions,
  UNLOCK_COOKIE,
} from "@/lib/unlock";

const unlockSchema = z.object({
  password: z.string().min(1, "Enter the password"),
  next: z.string().optional(),
});

export type UnlockState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function unlockAction(
  _prev: UnlockState,
  formData: FormData
): Promise<UnlockState> {
  const parsed = unlockSchema.safeParse({
    password: formData.get("password"),
    next: formData.get("next") || "/",
  });

  if (!parsed.success) {
    return {
      error: "Enter the app password.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  if (!process.env.APP_ACCESS_PASSWORD) {
    return {
      error: "App password is not configured. Set APP_ACCESS_PASSWORD in .env.",
    };
  }

  if (!checkAppPassword(parsed.data.password)) {
    return { error: "Wrong password." };
  }

  const jar = await cookies();
  jar.set(UNLOCK_COOKIE, createUnlockToken(), unlockCookieOptions());

  const next = parsed.data.next?.startsWith("/") ? parsed.data.next : "/";
  redirect(next);
}

export async function lockAction() {
  const jar = await cookies();
  jar.delete(UNLOCK_COOKIE);
  redirect("/unlock");
}

/** @deprecated use lockAction — kept so older imports do not break */
export async function logoutAction() {
  return lockAction();
}
