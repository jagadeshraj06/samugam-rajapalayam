import "server-only";

import { prisma } from "@/lib/prisma";

export async function listFestivalEvents() {
  return prisma.festivalEvent.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { lineItems: true } },
    },
  });
}

export async function getFestivalSummary(eventId?: string) {
  const event = eventId
    ? await prisma.festivalEvent.findUnique({
        where: { id: eventId },
        include: { lineItems: { orderBy: { createdAt: "desc" } } },
      })
    : await prisma.festivalEvent.findFirst({
        orderBy: { createdAt: "desc" },
        include: { lineItems: { orderBy: { createdAt: "desc" } } },
      });

  if (!event) return null;

  const sum = event.lineItems.reduce((s, i) => s + Number(i.amount), 0);
  const budget = event.budget != null ? Number(event.budget) : null;
  const mismatch =
    budget != null ? Math.round((sum - budget) * 100) / 100 : null;

  const byVendor = new Map<string, number>();
  for (const item of event.lineItems) {
    byVendor.set(
      item.vendorName,
      (byVendor.get(item.vendorName) ?? 0) + Number(item.amount)
    );
  }

  return {
    event,
    sum,
    budget,
    mismatch,
    vendorTotals: [...byVendor.entries()]
      .map(([vendor, total]) => ({ vendor, total }))
      .sort((a, b) => b.total - a.total),
  };
}
