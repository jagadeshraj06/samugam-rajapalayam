import type { DueStatus } from "@/lib/dues-status";
import type { getMemberProfile } from "@/lib/data/member-profile";

export type SerializedMemberProfile = {
  member: {
    id: string;
    name: string;
    displayId: string;
    phone: string | null;
    address: string | null;
    remark: string | null;
    status: string;
    taxCategory: string | null;
    taxCustomPaise: string | null;
    exemptReason: string | null;
    whatsappOptIn: boolean;
    createdAt: string;
    deactivatedAt: string | null;
    deactivateReason: string | null;
  };
  campaign: {
    name: string;
    financialYear: string;
  };
  taxStandardPaise: string;
  taxHalfPaise: string;
  dues: Array<{
    id: string;
    taxYear: string;
    kind: string;
    campaignName: string | null;
    amountPaise: string;
    waivedPaise: string;
    waiveReason: string | null;
    collectedPaise: string;
    outstandingPaise: string;
    status: DueStatus;
    note: string | null;
    effectiveFrom: string;
  }>;
  payments: Array<{
    id: string;
    amountPaise: string;
    paidOn: string;
    mode: string;
    remark: string | null;
    receiptId: string | null;
    receiptNumber: string | null;
    voidedAt: string | null;
    voidReason: string | null;
    allocations: Array<{
      dueYear: string;
      dueKind: string;
      amountPaise: string;
    }>;
  }>;
  rentPayments: Array<{
    id: string;
    propertyName: string;
    rentMonth: string;
    paidOn: string;
    amountPaise: string;
    mode: string;
    remark: string | null;
    receiptId: string | null;
  }>;
  loans: Array<{
    id: string;
    principalPaise: string;
    interestAccruedPaise: string;
    startDate: string;
    isClosed: boolean;
    remark: string | null;
    repayments: Array<{
      id: string;
      paidOn: string;
      amountPaise: string;
      target: string;
      remark: string | null;
      receiptId: string | null;
    }>;
  }>;
  legacyPayments: Array<{
    id: string;
    campaignName: string;
    financialYear: string;
    amountPaise: string;
    paidOn: string;
    mode: string;
    receiptNumber: string | null;
    receiptId: string | null;
  }>;
  notes: Array<{ id: string; body: string; createdAt: string }>;
  timeline: Array<{
    id: string;
    at: string;
    kind: string;
    title: string;
    detail: string | null;
    amountPaise: string | null;
    direction: "IN" | "OUT" | "NEUTRAL" | null;
    receiptId: string | null;
    receiptNumber: string | null;
    meta: string | null;
  }>;
  stats: {
    receiptCount: number;
    paymentCount: number;
    dueYearCount: number;
    rentPaymentCount: number;
    loanCount: number;
  };
  totals: {
    totalPaidPaise: string;
    totalOutstandingPaise: string;
    advancePaise: string;
  };
  openDue: { id: string; outstandingPaise: string } | null;
  currentYearDue: {
    id: string;
    status: DueStatus;
    outstandingPaise: string;
    amountPaise: string;
  } | null;
};

export function serializeMemberProfile(
  profile: NonNullable<Awaited<ReturnType<typeof getMemberProfile>>>
): SerializedMemberProfile {
  return {
    member: {
      id: profile.member.id,
      name: profile.member.name,
      displayId: profile.member.displayId,
      phone: profile.member.phone,
      address: profile.member.address,
      remark: profile.member.remark,
      status: profile.member.status,
      taxCategory: profile.member.taxCategory,
      taxCustomPaise: profile.member.taxCustomPaise?.toString() ?? null,
      exemptReason: profile.member.exemptReason,
      whatsappOptIn: profile.member.whatsappOptIn,
      createdAt: profile.member.createdAt.toISOString(),
      deactivatedAt: profile.member.deactivatedAt?.toISOString() ?? null,
      deactivateReason: profile.member.deactivateReason,
    },
    campaign: {
      name: profile.campaign.name,
      financialYear: profile.campaign.financialYear,
    },
    taxStandardPaise: profile.settings.taxStandardPaise.toString(),
    taxHalfPaise: profile.settings.taxHalfPaise.toString(),
    dues: profile.dues.map((d) => ({
      id: d.id,
      taxYear: d.taxYear,
      kind: d.kind,
      campaignName: d.campaignName,
      amountPaise: d.amountPaise.toString(),
      waivedPaise: d.waivedPaise.toString(),
      waiveReason: d.waiveReason,
      collectedPaise: d.collectedPaise.toString(),
      outstandingPaise: d.outstandingPaise.toString(),
      status: d.status,
      note: d.note,
      effectiveFrom: d.effectiveFrom.toISOString(),
    })),
    payments: profile.payments.map((p) => ({
      id: p.id,
      amountPaise: p.amountPaise.toString(),
      paidOn: p.paidOn.toISOString(),
      mode: p.mode,
      remark: p.remark,
      receiptId: p.receiptId,
      receiptNumber: p.receiptNumber,
      voidedAt: p.voidedAt?.toISOString() ?? null,
      voidReason: p.voidReason,
      allocations: p.allocations.map((a) => ({
        dueYear: a.dueYear,
        dueKind: a.dueKind,
        amountPaise: a.amountPaise.toString(),
      })),
    })),
    rentPayments: profile.rentPayments.map((rp) => ({
      id: rp.id,
      propertyName: rp.propertyName,
      rentMonth: rp.rentMonth.toISOString(),
      paidOn: rp.paidOn.toISOString(),
      amountPaise: rp.amountPaise.toString(),
      mode: rp.mode,
      remark: rp.remark,
      receiptId: rp.receiptId,
    })),
    loans: profile.loans.map((l) => ({
      id: l.id,
      principalPaise: l.principalPaise.toString(),
      interestAccruedPaise: l.interestAccruedPaise.toString(),
      startDate: l.startDate.toISOString(),
      isClosed: l.isClosed,
      remark: l.remark,
      repayments: l.repayments.map((r) => ({
        id: r.id,
        paidOn: r.paidOn.toISOString(),
        amountPaise: r.amountPaise.toString(),
        target: r.target,
        remark: r.remark,
        receiptId: r.receiptId,
      })),
    })),
    legacyPayments: profile.legacyPayments.map((lp) => ({
      id: lp.id,
      campaignName: lp.campaignName,
      financialYear: lp.financialYear,
      amountPaise: lp.amountPaise.toString(),
      paidOn: lp.paidOn.toISOString(),
      mode: lp.mode,
      receiptNumber: lp.receiptNumber,
      receiptId: lp.receiptId,
    })),
    notes: profile.notes.map((n) => ({
      id: n.id,
      body: n.body,
      createdAt: n.createdAt.toISOString(),
    })),
    timeline: profile.timeline.map((t) => ({
      id: t.id,
      at: t.at.toISOString(),
      kind: t.kind,
      title: t.title,
      detail: t.detail ?? null,
      amountPaise: t.amountPaise?.toString() ?? null,
      direction: t.direction ?? null,
      receiptId: t.receiptId ?? null,
      receiptNumber: t.receiptNumber ?? null,
      meta: t.meta ?? null,
    })),
    stats: profile.stats,
    totals: {
      totalPaidPaise: profile.totals.totalPaidPaise.toString(),
      totalOutstandingPaise: profile.totals.totalOutstandingPaise.toString(),
      advancePaise: profile.totals.advancePaise.toString(),
    },
    openDue: profile.openDue
      ? {
          id: profile.openDue.id,
          outstandingPaise: profile.openDue.outstandingPaise.toString(),
        }
      : null,
    currentYearDue: profile.currentYearDue
      ? {
          id: profile.currentYearDue.id,
          status: profile.currentYearDue.status,
          outstandingPaise: profile.currentYearDue.outstandingPaise.toString(),
          amountPaise: profile.currentYearDue.amountPaise.toString(),
        }
      : null,
  };
}