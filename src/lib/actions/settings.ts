"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { rupeesToPaise } from "@/lib/money-paise";
import {
  settingsFormSchema,
  type SettingsFormInput,
} from "@/lib/validations/settings";

function emptyToNull(value: string | undefined | null): string | null {
  const t = value?.trim();
  return t ? t : null;
}

export async function getOrCreateSettings() {
  const existing = await prisma.settings.findFirst({
    orderBy: { updatedAt: "desc" },
  });
  if (existing) return existing;
  return prisma.settings.create({ data: {} });
}

export async function updateSettingsAction(
  input: SettingsFormInput
): Promise<ActionResult> {
  try {
    const user = await requirePermission("settings:write");
    const parsed = settingsFormSchema.safeParse(input);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid settings");
    }

    const data = parsed.data;
    const settings = await getOrCreateSettings();

    await prisma.settings.update({
      where: { id: settings.id },
      data: {
        communityName: data.communityName,
        communityNameEn: emptyToNull(data.communityNameEn),
        address: emptyToNull(data.address),
        contactPhone: emptyToNull(data.contactPhone),
        contactEmail: emptyToNull(data.contactEmail),
        logoUrl: emptyToNull(data.logoUrl),
        signatureUrl: emptyToNull(data.signatureUrl),
        receiptPrefix: data.receiptPrefix,
        expenseVoucherPrefix: data.expenseVoucherPrefix,
        interestRateMonthly: new Prisma.Decimal(
          data.interestRateMonthlyPercent / 100
        ),
        interestPostMonths: data.interestPostMonths,
        backupFrequency: data.backupFrequency,
        backupTime: data.backupTime,
        backupRetainDays: data.backupRetainDays,
        deathContributionPaise: rupeesToPaise(
          String(data.deathContributionRupees)
        ),
      },
    });

    await writeAuditLog({
      userId: user.id,
      action: "UPDATE",
      entityType: "Settings",
      entityId: settings.id,
      summary: "Updated community settings",
    });

    revalidatePath("/settings");
    revalidatePath("/audit");
    return ok();
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Could not save settings.";
    return fail(message);
  }
}

/** Mock backup: stamps lastBackupAt and writes a BACKUP audit row. */
export async function runBackupAction(): Promise<ActionResult> {
  try {
    const user = await requirePermission("backup:run");
    const settings = await getOrCreateSettings();
    const now = new Date();

    await prisma.settings.update({
      where: { id: settings.id },
      data: { lastBackupAt: now },
    });

    await writeAuditLog({
      userId: user.id,
      action: "BACKUP",
      entityType: "Settings",
      entityId: settings.id,
      summary: "Office backup recorded",
      details: {
        frequency: settings.backupFrequency,
        retainDays: settings.backupRetainDays,
        at: now.toISOString(),
      },
    });

    revalidatePath("/audit");
    revalidatePath("/settings");
    return ok();
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Could not record backup.";
    return fail(message);
  }
}
