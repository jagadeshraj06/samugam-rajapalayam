import "server-only";

import { prisma } from "@/lib/prisma";

export async function getSettings() {
  let settings = await prisma.settings.findFirst();
  if (!settings) {
    settings = await prisma.settings.create({
      data: {},
    });
  }
  return settings;
}

export async function updateSettings(data: {
  communityName?: string;
  communityNameEn?: string | null;
  address?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  receiptPrefix?: string;
  expenseVoucherPrefix?: string;
  nextReceiptNumber?: number;
  interestRateMonthly?: number;
  interestPostMonths?: number;
  backupFrequency?: string;
  backupTime?: string;
  backupRetainDays?: number;
  deathContributionPaise?: bigint;
}) {
  const current = await getSettings();
  return prisma.settings.update({
    where: { id: current.id },
    data,
  });
}
