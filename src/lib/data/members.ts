import "server-only";

import { calcDueStatus, type DueStatus } from "@/lib/dues-status";
import { ensureFinanceBootstrap } from "@/lib/finance/bootstrap";
import { normalizeName } from "@/lib/import/normalize";
import { prisma } from "@/lib/prisma";

export async function listMembers(opts?: {
  q?: string;
  taxFilter?: "all" | "paid" | "pending";
}) {
  const q = opts?.q?.trim();
  const { campaign } = await ensureFinanceBootstrap();

  const members = await prisma.member.findMany({
    where: {
      deletedAt: null,
      isNonMemberPayer: false,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { nameNormalized: { contains: normalizeName(q) } },
              { phone: { contains: q } },
              { remark: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ memberNo: "asc" }, { name: "asc" }],
  });

  const dues = await prisma.taxDue.findMany({
    where: {
      memberId: { in: members.map((m) => m.id) },
    },
    include: {
      allocations: {
        include: { payment: { select: { voidedAt: true } } },
      },
    },
  });

  const duesByMember = new Map<string, typeof dues>();
  for (const d of dues) {
    const list = duesByMember.get(d.memberId) ?? [];
    list.push(d);
    duesByMember.set(d.memberId, list);
  }

  let rows = members.map((m) => {
    const memberDues = duesByMember.get(m.id) ?? [];
    const campaignTax = memberDues.find(
      (d) => d.campaignId === campaign.id && d.kind === "TAX"
    );
    let dueStatus: DueStatus | null = null;
    let outstandingPaise: bigint | null = null;
    let openingBalancePaise: bigint | null = null;
    let taxPaid = false;

    let totalOutstanding = 0n;
    for (const due of memberDues) {
      const allocatedPaise = due.allocations
        .filter((a) => !a.payment.voidedAt)
        .reduce((s, a) => s + a.amountPaise, 0n);
      const calc = calcDueStatus({
        amountPaise: due.amountPaise,
        waivedPaise: due.waivedPaise,
        allocatedPaise,
      });
      totalOutstanding += calc.outstandingPaise;
      if (due.taxYear === "OPENING" && due.kind === "ARREARS") {
        openingBalancePaise = due.amountPaise;
      }
    }

    let currentTaxDueId: string | null = null;
    if (campaignTax) {
      currentTaxDueId = campaignTax.id;
      const allocatedPaise = campaignTax.allocations
        .filter((a) => !a.payment.voidedAt)
        .reduce((s, a) => s + a.amountPaise, 0n);
      const calc = calcDueStatus({
        amountPaise: campaignTax.amountPaise,
        waivedPaise: campaignTax.waivedPaise,
        allocatedPaise,
      });
      dueStatus = calc.status;
      taxPaid = calc.status === "PAID" || calc.status === "WAIVED";
    }

    outstandingPaise = totalOutstanding > 0n ? totalOutstanding : null;
    return {
      ...m,
      taxPaid,
      dueStatus,
      outstandingPaise,
      openingBalancePaise,
      currentTaxDueId,
    };
  });

  if (opts?.taxFilter === "paid") {
    rows = rows.filter((m) => m.taxPaid);
  }
  if (opts?.taxFilter === "pending") {
    rows = rows.filter(
      (m) =>
        !m.taxPaid &&
        (m.dueStatus === "PENDING" ||
          m.dueStatus === "PARTIAL" ||
          m.dueStatus === "OVERDUE" ||
          m.dueStatus == null)
    );
  }

  return { rows, campaignName: campaign.name, total: members.length };
}
