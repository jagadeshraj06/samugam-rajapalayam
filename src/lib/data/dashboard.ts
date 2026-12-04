import "server-only";

import { ensureFinanceBootstrap } from "@/lib/finance/bootstrap";
import { prisma } from "@/lib/prisma";

export async function getDashboardStats() {
  const { campaign, settings } = await ensureFinanceBootstrap();

  const [memberCount, ledgerAgg, loanAgg, dues] = await Promise.all([
    prisma.member.count({
      where: { deletedAt: null, isNonMemberPayer: false, status: "ACTIVE" },
    }),
    prisma.ledgerEntry.aggregate({
      _sum: { income: true, expense: true },
    }),
    prisma.loan.aggregate({
      where: { isClosed: false },
      _sum: { principal: true, interestAccrued: true },
      _count: true,
    }),
    prisma.taxDue.findMany({
      where: {
        campaignId: campaign.id,
        member: {
          deletedAt: null,
          isNonMemberPayer: false,
          status: "ACTIVE",
        },
      },
      include: {
        allocations: {
          include: { payment: { select: { voidedAt: true } } },
        },
      },
    }),
  ]);

  const byMember = new Map<
    string,
    { amountPaise: bigint; waivedPaise: bigint; allocatedPaise: bigint }
  >();

  for (const d of dues) {
    const allocatedPaise = d.allocations
      .filter((a) => !a.payment.voidedAt)
      .reduce((s, a) => s + a.amountPaise, 0n);
    const cur = byMember.get(d.memberId) ?? {
      amountPaise: 0n,
      waivedPaise: 0n,
      allocatedPaise: 0n,
    };
    cur.amountPaise += d.amountPaise;
    cur.waivedPaise += d.waivedPaise;
    cur.allocatedPaise += allocatedPaise;
    byMember.set(d.memberId, cur);
  }

  let collectedPaise = 0n;
  let pendingAmountPaise = 0n;
  let paidCount = 0;
  let pendingDues = 0;

  for (const totals of byMember.values()) {
    collectedPaise += totals.allocatedPaise;
    const outstanding =
      totals.amountPaise - totals.waivedPaise - totals.allocatedPaise;
    if (outstanding > 0n) {
      pendingDues += 1;
      pendingAmountPaise += outstanding;
    } else if (totals.amountPaise > 0n) {
      paidCount += 1;
    }
  }

  const assessedCount =
    byMember.size > 0
      ? byMember.size
      : memberCount;

  return {
    memberCount,
    campaignName: campaign.name,
    collected: Number(collectedPaise) / 100,
    paidCount,
    assessedCount,
    pendingDues,
    pendingAmount: Number(pendingAmountPaise) / 100,
    ledgerIncome: Number(ledgerAgg._sum.income ?? 0),
    ledgerExpense: Number(ledgerAgg._sum.expense ?? 0),
    loanCount: loanAgg._count,
    loanPrincipal: Number(loanAgg._sum.principal ?? 0),
    loanInterest: Number(loanAgg._sum.interestAccrued ?? 0),
    deathContributionRupees:
      Number(settings.deathContributionPaise ?? 2000n) / 100,
  };
}
