import "server-only";

import { calcDueStatus, type DueStatus } from "@/lib/dues-status";
import { ensureFinanceBootstrap } from "@/lib/finance/bootstrap";
import { OPENING_BALANCE_TAX_YEAR } from "@/lib/finance/opening-balance";
import { formatMemberId } from "@/lib/member-id";
import { prisma } from "@/lib/prisma";

export type MemberTimelineEvent = {
  id: string;
  at: Date;
  kind:
    | "REGISTERED"
    | "TAX_DUE"
    | "TAX_PAYMENT"
    | "PAYMENT_VOID"
    | "RENT"
    | "LOAN"
    | "LOAN_REPAYMENT"
    | "LEDGER"
    | "LEGACY_TAX"
    | "NOTE"
    | "AUDIT";
  title: string;
  detail?: string | null;
  amountPaise?: bigint | null;
  direction?: "IN" | "OUT" | "NEUTRAL";
  receiptId?: string | null;
  receiptNumber?: string | null;
  meta?: string | null;
};

function pushTimeline(events: MemberTimelineEvent[], event: MemberTimelineEvent) {
  events.push(event);
}

export async function getMemberProfile(memberId: string) {
  const { campaign, settings } = await ensureFinanceBootstrap();

  const member = await prisma.member.findFirst({
    where: { id: memberId, deletedAt: null },
  });
  if (!member) return null;

  const [
    dues,
    payments,
    rentPayments,
    loans,
    ledgerEntries,
    legacyPayments,
    notes,
    auditLogs,
  ] = await Promise.all([
    prisma.taxDue.findMany({
      where: { memberId },
      include: {
        allocations: {
          include: { payment: { select: { voidedAt: true, id: true } } },
        },
        campaign: { select: { name: true, financialYear: true } },
      },
      orderBy: [{ taxYear: "desc" }, { createdAt: "desc" }],
    }),
    prisma.moneyPayment.findMany({
      where: { memberId },
      include: {
        receipt: true,
        allocations: {
          include: { due: { select: { taxYear: true, kind: true } } },
        },
      },
      orderBy: { paidOn: "desc" },
    }),
    prisma.rentPayment.findMany({
      where: { memberId },
      include: {
        lease: { include: { property: { select: { name: true, type: true } } } },
      },
      orderBy: { paidOn: "desc" },
    }),
    prisma.loan.findMany({
      where: { borrowerId: memberId },
      include: { repayments: { orderBy: { paidOn: "desc" } } },
      orderBy: { startDate: "desc" },
    }),
    prisma.ledgerEntry.findMany({
      where: { memberId, voidedAt: null },
      include: {
        category: { select: { name: true } },
        receipt: { select: { fullNumber: true } },
      },
      orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
      take: 200,
    }),
    prisma.taxPayment.findMany({
      where: { memberId },
      include: {
        receipt: true,
        campaign: { select: { name: true, financialYear: true } },
      },
      orderBy: { paidOn: "desc" },
    }),
    prisma.memberNote.findMany({
      where: { memberId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.auditLog.findMany({
      where: {
        OR: [
          { entityType: "member", entityId: memberId },
          { entityType: "Member", entityId: memberId },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const dueRows = dues.map((d) => {
    const allocatedPaise = d.allocations
      .filter((a) => !a.payment.voidedAt)
      .reduce((s, a) => s + a.amountPaise, 0n);
    const { status, outstandingPaise, collectedPaise } = calcDueStatus({
      amountPaise: d.amountPaise,
      waivedPaise: d.waivedPaise,
      allocatedPaise,
    });
    return {
      id: d.id,
      taxYear: d.taxYear,
      kind: d.kind,
      campaignName: d.campaign?.name ?? null,
      financialYear: d.campaign?.financialYear ?? null,
      amountPaise: d.amountPaise,
      waivedPaise: d.waivedPaise,
      waiveReason: d.waiveReason,
      collectedPaise,
      outstandingPaise,
      status,
      note: d.note,
      effectiveFrom: d.effectiveFrom,
      createdAt: d.createdAt,
    };
  });

  const activePayments = payments.filter((p) => !p.voidedAt);
  const totalPaidPaise = activePayments.reduce((s, p) => s + p.amountPaise, 0n);
  const totalOutstandingPaise = dueRows.reduce(
    (s, d) => s + d.outstandingPaise,
    0n
  );

  let allocatedTotal = 0n;
  for (const d of dues) {
    for (const a of d.allocations) {
      if (!a.payment.voidedAt) allocatedTotal += a.amountPaise;
    }
  }
  const advancePaise =
    totalPaidPaise > allocatedTotal ? totalPaidPaise - allocatedTotal : 0n;

  const openDueCandidates = dueRows.filter(
    (d) =>
      d.outstandingPaise > 0n &&
      (d.status === "PENDING" ||
        d.status === "PARTIAL" ||
        d.status === "OVERDUE")
  );
  openDueCandidates.sort((a, b) => {
    const rank = (d: (typeof dueRows)[number]) => {
      if (d.taxYear === OPENING_BALANCE_TAX_YEAR && d.kind === "ARREARS") {
        return 0;
      }
      if (d.kind === "ARREARS") return 1;
      return 2;
    };
    return rank(a) - rank(b);
  });
  const openDue = openDueCandidates[0];

  const currentYearDue = dueRows.find(
    (d) => d.taxYear === campaign.financialYear && d.kind === "TAX"
  );

  const timeline: MemberTimelineEvent[] = [];

  pushTimeline(timeline, {
    id: `reg-${member.id}`,
    at: member.createdAt,
    kind: "REGISTERED",
    title: "Added to register",
    detail: formatMemberId(member.memberNo),
    direction: "NEUTRAL",
  });

  if (member.deactivatedAt) {
    pushTimeline(timeline, {
      id: `deact-${member.id}`,
      at: member.deactivatedAt,
      kind: "AUDIT",
      title: "Deactivated",
      detail: member.deactivateReason,
      direction: "NEUTRAL",
    });
  }

  for (const d of dueRows) {
    pushTimeline(timeline, {
      id: `due-${d.id}`,
      at: d.effectiveFrom,
      kind: "TAX_DUE",
      title: `Tax due · ${d.taxYear}`,
      detail:
        [d.campaignName, d.kind !== "TAX" ? d.kind : null, d.note]
          .filter(Boolean)
          .join(" · ") || null,
      amountPaise: d.amountPaise,
      direction: "OUT",
      meta: d.status,
    });
  }

  for (const p of payments) {
    const allocSummary = p.allocations
      .map((a) => `${a.due.taxYear}: ₹${Number(a.amountPaise) / 100}`)
      .join(", ");
    if (p.voidedAt) {
      pushTimeline(timeline, {
        id: `void-${p.id}`,
        at: p.voidedAt,
        kind: "PAYMENT_VOID",
        title: "Payment voided",
        detail: p.voidReason ?? p.remark,
        amountPaise: p.amountPaise,
        direction: "NEUTRAL",
        receiptId: p.receiptId,
        receiptNumber: p.receipt?.fullNumber ?? null,
      });
    } else {
      pushTimeline(timeline, {
        id: `pay-${p.id}`,
        at: p.paidOn,
        kind: "TAX_PAYMENT",
        title: "Tax payment",
        detail:
          [allocSummary, p.remark].filter(Boolean).join(" · ") || null,
        amountPaise: p.amountPaise,
        direction: "IN",
        receiptId: p.receiptId,
        receiptNumber: p.receipt?.fullNumber ?? null,
        meta: p.mode,
      });
    }
  }

  for (const rp of rentPayments) {
    const prop = rp.lease?.property?.name ?? "Property";
    pushTimeline(timeline, {
      id: `rent-${rp.id}`,
      at: rp.paidOn,
      kind: "RENT",
      title: `Rent · ${prop}`,
      detail: `Month ${rp.rentMonth.toISOString().slice(0, 7)}`,
      amountPaise: rp.amountPaise ?? BigInt(Math.round(Number(rp.amount) * 100)),
      direction: "IN",
      receiptId: rp.receiptId,
      meta: rp.mode,
    });
  }

  for (const loan of loans) {
    pushTimeline(timeline, {
      id: `loan-${loan.id}`,
      at: loan.startDate,
      kind: "LOAN",
      title: "Loan principal",
      detail: loan.remark,
      amountPaise:
        loan.principalPaise ??
        BigInt(Math.round(Number(loan.principal) * 100)),
      direction: "OUT",
    });
    for (const r of loan.repayments) {
      pushTimeline(timeline, {
        id: `lrep-${r.id}`,
        at: r.paidOn,
        kind: "LOAN_REPAYMENT",
        title: `Loan repayment · ${r.target}`,
        detail: r.remark,
        amountPaise:
          r.amountPaise ?? BigInt(Math.round(Number(r.amount) * 100)),
        direction: "IN",
        receiptId: r.receiptId,
      });
    }
  }

  for (const lp of legacyPayments) {
    if (lp.moneyPaymentId) continue;
    pushTimeline(timeline, {
      id: `legacy-${lp.id}`,
      at: lp.paidOn,
      kind: "LEGACY_TAX",
      title: `Tax payment (imported) · ${lp.campaign.name}`,
      detail: lp.remark,
      amountPaise: BigInt(Math.round(Number(lp.amount) * 100)),
      direction: "IN",
      receiptId: lp.receiptId,
      receiptNumber: lp.receipt?.fullNumber ?? null,
      meta: lp.mode,
    });
  }

  for (const e of ledgerEntries) {
    if (e.moneyPaymentId) continue;
    const paise =
      e.amountPaise ??
      BigInt(
        Math.round(
          Math.abs(Number(e.income) - Number(e.expense)) * 100
        )
      );
    const isIn = e.direction === "IN" || Number(e.income) > 0;
    pushTimeline(timeline, {
      id: `led-${e.id}`,
      at: e.entryDate ?? e.createdAt,
      kind: "LEDGER",
      title: e.category?.name ?? e.partyName,
      detail: e.remark,
      amountPaise: paise > 0n ? paise : null,
      direction: isIn ? "IN" : "OUT",
      receiptId: e.receiptId,
      receiptNumber: e.receipt?.fullNumber ?? null,
    });
  }

  for (const n of notes) {
    pushTimeline(timeline, {
      id: `note-${n.id}`,
      at: n.createdAt,
      kind: "NOTE",
      title: "Note",
      detail: n.body,
      direction: "NEUTRAL",
    });
  }

  for (const a of auditLogs) {
    pushTimeline(timeline, {
      id: `audit-${a.id}`,
      at: a.createdAt,
      kind: "AUDIT",
      title: a.summary,
      direction: "NEUTRAL",
    });
  }

  timeline.sort((a, b) => b.at.getTime() - a.at.getTime());

  const receiptCount = new Set(
    [
      ...activePayments.map((p) => p.receiptId),
      ...rentPayments.map((r) => r.receiptId),
      ...legacyPayments.map((l) => l.receiptId),
    ].filter(Boolean)
  ).size;

  return {
    member: {
      ...member,
      displayId: formatMemberId(member.memberNo),
    },
    campaign,
    settings,
    dues: dueRows,
    payments: payments.map((p) => ({
      id: p.id,
      amountPaise: p.amountPaise,
      paidOn: p.paidOn,
      mode: p.mode,
      remark: p.remark,
      receiptId: p.receiptId,
      receiptNumber: p.receipt?.fullNumber ?? null,
      voidedAt: p.voidedAt,
      voidReason: p.voidReason,
      allocations: p.allocations.map((a) => ({
        dueYear: a.due.taxYear,
        dueKind: a.due.kind,
        amountPaise: a.amountPaise,
      })),
    })),
    rentPayments: rentPayments.map((rp) => ({
      id: rp.id,
      propertyName: rp.lease?.property?.name ?? "—",
      rentMonth: rp.rentMonth,
      paidOn: rp.paidOn,
      amountPaise:
        rp.amountPaise ?? BigInt(Math.round(Number(rp.amount) * 100)),
      mode: rp.mode,
      remark: rp.remark,
      receiptId: rp.receiptId,
    })),
    loans: loans.map((l) => ({
      id: l.id,
      borrowerName: l.borrowerName,
      principalPaise:
        l.principalPaise ?? BigInt(Math.round(Number(l.principal) * 100)),
      interestAccruedPaise:
        l.interestAccruedPaise ??
        BigInt(Math.round(Number(l.interestAccrued) * 100)),
      startDate: l.startDate,
      isClosed: l.isClosed,
      remark: l.remark,
      repayments: l.repayments.map((r) => ({
        id: r.id,
        paidOn: r.paidOn,
        amountPaise:
          r.amountPaise ?? BigInt(Math.round(Number(r.amount) * 100)),
        target: r.target,
        remark: r.remark,
        receiptId: r.receiptId,
      })),
    })),
    legacyPayments: legacyPayments
      .filter((lp) => !lp.moneyPaymentId)
      .map((lp) => ({
        id: lp.id,
        campaignName: lp.campaign.name,
        financialYear: lp.campaign.financialYear,
        amountPaise: BigInt(Math.round(Number(lp.amount) * 100)),
        paidOn: lp.paidOn,
        mode: lp.mode,
        receiptNumber: lp.receipt?.fullNumber ?? null,
        receiptId: lp.receiptId,
      })),
    notes: notes.map((n) => ({
      id: n.id,
      body: n.body,
      createdAt: n.createdAt,
    })),
    timeline,
    stats: {
      receiptCount,
      paymentCount: activePayments.length,
      dueYearCount: dueRows.length,
      rentPaymentCount: rentPayments.length,
      loanCount: loans.filter((l) => !l.isClosed).length,
    },
    totals: {
      totalPaidPaise,
      totalOutstandingPaise,
      advancePaise,
    },
    openDue,
    currentYearDue,
  };
}

export type MemberDueRow = {
  id: string;
  taxYear: string;
  kind: string;
  amountPaise: bigint;
  collectedPaise: bigint;
  outstandingPaise: bigint;
  status: DueStatus;
};