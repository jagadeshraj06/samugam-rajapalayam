import "server-only";

import { prisma } from "@/lib/prisma";

export async function listLedgerEntries(opts?: { limit?: number }) {
  const entries = await prisma.ledgerEntry.findMany({
    include: { category: true },
    orderBy: [{ hasNoDate: "asc" }, { entryDate: "desc" }, { createdAt: "desc" }],
    take: opts?.limit,
  });

  const totals = await prisma.ledgerEntry.aggregate({
    _sum: { income: true, expense: true },
    _count: true,
  });

  const undated = await prisma.ledgerEntry.count({ where: { hasNoDate: true } });
  const orphans = await prisma.ledgerEntry.count({
    where: { partyName: { startsWith: "(பெயர் இல்லை" } },
  });

  let running = 0;
  // chronological for balance: reverse the display order
  const chrono = [...entries].reverse();
  const withBalance = chrono.map((e) => {
    running += Number(e.income) - Number(e.expense);
    return { ...e, balance: running };
  });

  return {
    entries: withBalance.reverse(),
    income: Number(totals._sum.income ?? 0),
    expense: Number(totals._sum.expense ?? 0),
    count: totals._count,
    undated,
    orphans,
    balance: Number(totals._sum.income ?? 0) - Number(totals._sum.expense ?? 0),
  };
}
