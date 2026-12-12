import "server-only";

import { prisma } from "@/lib/prisma";

export async function listAuditLogs(limit = 100) {
  return prisma.auditLog.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}