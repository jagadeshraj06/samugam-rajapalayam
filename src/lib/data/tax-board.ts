import "server-only";

import { calcDueStatus, type DueStatus } from "@/lib/dues-status";
import { ensureFinanceBootstrap } from "@/lib/finance/bootstrap";
import { formatMemberId } from "@/lib/member-id";
import { prisma } from "@/lib/prisma";

export type TaxBoardStatusFilter =
  | DueStatus
  | "ALL"
  | "OPEN";

export async function getTaxBoard(opts?: {
  status?: TaxBoardStatusFilter;
  q?: string;
}) {
  const { campaign, settings } = await ensureFinanceBootstrap();
  const q = opts?.q?.trim().toLowerCase();

  const dues = await prisma.taxDue.findMany({
    where: {
      campaignId: campaign.id,
      kind: "TAX",
      member: {
        deletedAt: null,
        isNonMemberPayer: false,
        status: "ACTIVE",
      },
    },
    include: {
      member: true,
      allocations: {
        include: { payment: { select: { voidedAt: true } } },
      },
    },
    orderBy: { member: { name: "asc" } },
  });

  const allRowsBase = dues.map((d) => {
    const allocatedPaise = d.allocations
      .filter((a) => !a.payment.voidedAt)
      .reduce((s, a) => s + a.amountPaise, 0n);
    const calc = calcDueStatus({
      amountPaise: d.amountPaise,
      waivedPaise: d.waivedPaise,
      allocatedPaise,
    });
    return {
      dueId: d.id,
      memberId: d.member.id,
      displayId: formatMemberId(d.member.memberNo),
      name: d.member.name,
      phone: d.member.phone,
      remark: d.member.remark,
      taxCategory: d.member.taxCategory,
      taxYear: d.taxYear,
      amountPaise: d.amountPaise,
      waivedPaise: d.waivedPaise,
      allocatedPaise,
      collectedPaise: calc.collectedPaise,
      outstandingPaise: calc.outstandingPaise,
      status: calc.status,
    };
  });

  const memberIds = allRowsBase.map((r) => r.memberId);
  const extraDues =
    memberIds.length === 0
      ? []
      : await prisma.taxDue.findMany({
          where: {
            campaignId: campaign.id,
            kind: { not: "TAX" },
            memberId: { in: memberIds },
          },
          include: {
            allocations: {
              include: { payment: { select: { voidedAt: true } } },
            },
          },
        });

  const extraByMember = new Map<
    string,
    { amountPaise: bigint; waivedPaise: bigint; allocatedPaise: bigint }
  >();
  for (const d of extraDues) {
    const allocatedPaise = d.allocations
      .filter((a) => !a.payment.voidedAt)
      .reduce((s, a) => s + a.amountPaise, 0n);
    const cur = extraByMember.get(d.memberId) ?? {
      amountPaise: 0n,
      waivedPaise: 0n,
      allocatedPaise: 0n,
    };
    cur.amountPaise += d.amountPaise;
    cur.waivedPaise += d.waivedPaise;
    cur.allocatedPaise += allocatedPaise;
    extraByMember.set(d.memberId, cur);
  }

  const allRows = allRowsBase.map((r) => {
    const x = extraByMember.get(r.memberId);
    if (!x) return r;
    const amountPaise = r.amountPaise + x.amountPaise;
    const waivedPaise = r.waivedPaise + x.waivedPaise;
    const allocatedPaise = r.allocatedPaise + x.allocatedPaise;
    const calc = calcDueStatus({
      amountPaise,
      waivedPaise,
      allocatedPaise,
    });
    return {
      ...r,
      amountPaise,
      waivedPaise,
      collectedPaise: calc.collectedPaise,
      outstandingPaise: calc.outstandingPaise,
      status: calc.status,
    };
  });

  let searched = allRows;
  if (q) {
    searched = allRows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.displayId.toLowerCase().includes(q) ||
        (r.phone ?? "").includes(q) ||
        (r.remark ?? "").toLowerCase().includes(q)
    );
  }

  const statusFilter = opts?.status ?? "ALL";
  let rows = searched;
  if (statusFilter === "OPEN") {
    rows = searched.filter((r) => r.outstandingPaise > 0n);
  } else if (statusFilter !== "ALL") {
    rows = searched.filter((r) => r.status === statusFilter);
  }

  /** Campaign totals — always full board (not search/status filtered). */
  const boardTotals = {
    duePaise: allRows.reduce((s, r) => s + r.amountPaise, 0n),
    collectedPaise: allRows.reduce((s, r) => s + r.collectedPaise, 0n),
    outstandingPaise: allRows.reduce((s, r) => s + r.outstandingPaise, 0n),
    paid: allRows.filter((r) => r.status === "PAID" || r.status === "WAIVED")
      .length,
    partial: allRows.filter((r) => r.status === "PARTIAL").length,
    pending: allRows.filter(
      (r) => r.status === "PENDING" || r.status === "OVERDUE"
    ).length,
    memberCount: allRows.length,
  };

  /** Filter pill counts — respect search `q`, ignore status filter. */
  const filterCounts = {
    all: searched.length,
    open: searched.filter((r) => r.outstandingPaise > 0n).length,
    pending: searched.filter((r) => r.status === "PENDING").length,
    partial: searched.filter((r) => r.status === "PARTIAL").length,
    paid: searched.filter((r) => r.status === "PAID" || r.status === "WAIVED")
      .length,
    overdue: searched.filter((r) => r.status === "OVERDUE").length,
  };

  const membersWithoutDue = await prisma.member.count({
    where: {
      deletedAt: null,
      isNonMemberPayer: false,
      status: "ACTIVE",
      taxDues: {
        none: { campaignId: campaign.id, kind: "TAX" },
      },
    },
  });

  return {
    campaign,
    settings,
    rows,
    totals: boardTotals,
    filterCounts,
    membersWithoutDue,
    matchedCount: rows.length,
  };
}
