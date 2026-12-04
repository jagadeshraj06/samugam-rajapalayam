"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  createUserSchema,
  updateUserSchema,
  type CreateUserInput,
  type UpdateUserInput,
} from "@/lib/validations/users";

export async function listAppUsers() {
  return prisma.appUser.findMany({
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
  });
}

export async function createUserAction(
  input: CreateUserInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await requirePermission("users:manage");
    const parsed = createUserSchema.safeParse(input);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid user");
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.appUser.findUnique({ where: { email } });
    if (existing) {
      return fail("A user with that email already exists.");
    }

    const id = randomUUID();
    const created = await prisma.appUser.create({
      data: {
        id,
        email,
        fullName: parsed.data.fullName,
        role: parsed.data.role,
        isActive: parsed.data.isActive,
      },
    });

    await writeAuditLog({
      userId: actor.id,
      action: "CREATE",
      entityType: "AppUser",
      entityId: created.id,
      summary: `Created user ${created.email} (${created.role})`,
    });

    revalidatePath("/users");
    revalidatePath("/audit");
    return ok({ id: created.id });
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Could not create user.";
    return fail(message);
  }
}

export async function updateUserAction(
  input: UpdateUserInput
): Promise<ActionResult> {
  try {
    const actor = await requirePermission("users:manage");
    const parsed = updateUserSchema.safeParse(input);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid user");
    }

    const target = await prisma.appUser.findUnique({
      where: { id: parsed.data.id },
    });
    if (!target) {
      return fail("User not found.");
    }

    const updated = await prisma.appUser.update({
      where: { id: parsed.data.id },
      data: {
        role: parsed.data.role,
        isActive: parsed.data.isActive,
        ...(parsed.data.fullName ? { fullName: parsed.data.fullName } : {}),
      },
    });

    await writeAuditLog({
      userId: actor.id,
      action: "UPDATE",
      entityType: "AppUser",
      entityId: updated.id,
      summary: `Updated ${updated.email}: role=${updated.role}, active=${updated.isActive}`,
    });

    revalidatePath("/users");
    revalidatePath("/audit");
    return ok();
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Could not update user.";
    return fail(message);
  }
}
