import "server-only";

import { prisma } from "@/lib/prisma";

export async function listAuditLogs(limit = 100) {
  return prisma.auditLog.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getBackupInfo() {
  const settings = await prisma.settings.findFirst();
  return {
    frequency: settings?.backupFrequency ?? "daily",
    time: settings?.backupTime ?? "02:00",
    retainDays: settings?.backupRetainDays ?? 30,
    lastBackupAt: settings?.lastBackupAt ?? null,
  };
}
