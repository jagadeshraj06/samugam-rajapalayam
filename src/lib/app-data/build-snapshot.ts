import "server-only";

import { connection } from "next/server";
import { cache } from "react";
import { getDashboardStats } from "@/lib/data/dashboard";
import { getFestivalSummary } from "@/lib/data/festivals";
import { listLoans } from "@/lib/data/loans";
import { getMemberProfile } from "@/lib/data/member-profile";
import { listMembers } from "@/lib/data/members";
import { getRentTotals } from "@/lib/data/properties";
import { getTaxBoard } from "@/lib/data/tax-board";
import { serializeMemberProfile } from "@/lib/member-profile-serialize";
import { prisma } from "@/lib/prisma";
import type { AppSnapshot } from "@/lib/app-data/types";

async function buildAppSnapshotUncached(): Promise<AppSnapshot> {
  await connection();
  const asOf = new Date();
  const [dashboard, taxBoard, membersList, receipts, loans, rent, festival] =
    await Promise.all([
      getDashboardStats(),
      getTaxBoard({ status: "ALL" }),
      listMembers({ taxFilter: "all" }),
      prisma.receipt.findMany({
        orderBy: [{ issuedOn: "desc" }, { number: "desc" }],
        take: 200,
      }),
      listLoans(),
      getRentTotals(asOf),
      getFestivalSummary(),
    ]);

  const memberProfiles: AppSnapshot["memberProfiles"] = {};
  const profiles = await Promise.all(
    membersList.rows.map((m) => getMemberProfile(m.id))
  );
  for (const p of profiles) {
    if (p) {
      memberProfiles[p.member.id] = serializeMemberProfile(p);
    }
  }

  const fy =
    profiles.find(Boolean)?.campaign.financialYear ??
    taxBoard.campaign.financialYear;

  return {
    loadedAt: asOf.toISOString(),
    dashboard: {
      ...dashboard,
      financialYear: fy,
    },
    tax: {
      rows: taxBoard.rows.map((r) => ({
        dueId: r.dueId,
        memberId: r.memberId,
        displayId: r.displayId,
        name: r.name,
        phone: r.phone,
        remark: r.remark,
        taxCategory: r.taxCategory,
        amountPaise: r.amountPaise.toString(),
        collectedPaise: r.collectedPaise.toString(),
        outstandingPaise: r.outstandingPaise.toString(),
        status: r.status,
      })),
      totals: {
        duePaise: taxBoard.totals.duePaise.toString(),
        collectedPaise: taxBoard.totals.collectedPaise.toString(),
        outstandingPaise: taxBoard.totals.outstandingPaise.toString(),
        paid: taxBoard.totals.paid,
        partial: taxBoard.totals.partial,
        pending: taxBoard.totals.pending,
        memberCount: taxBoard.totals.memberCount,
      },
      openUnpaid: taxBoard.filterCounts.open,
      membersWithoutDue: taxBoard.membersWithoutDue,
    },
    members: membersList.rows.map((m) => ({
      id: m.id,
      memberNo: m.memberNo,
      name: m.name,
      status: m.status,
      phone: m.phone,
      remark: m.remark,
      dueStatus: m.dueStatus,
      outstandingPaise: m.outstandingPaise?.toString() ?? null,
      openingBalancePaise: m.openingBalancePaise?.toString() ?? null,
      taxPaid: m.taxPaid,
    })),
    memberProfiles,
    receipts: receipts.map((r) => ({
      id: r.id,
      fullNumber: r.fullNumber,
      payerName: r.payerName,
      purpose: r.purpose,
      issuedOn: r.issuedOn.toISOString(),
      mode: r.mode,
      amountPaise: r.amountPaise?.toString() ?? null,
      amountLegacy: Number(r.amount),
      voidedAt: r.voidedAt?.toISOString() ?? null,
    })),
    loans: {
      rate: loans.rate,
      months: loans.months,
      rows: loans.rows.map((l) => ({
        id: l.id,
        borrowerName: l.borrowerName,
        principal: l.principal,
        interest: l.interest,
        nextQuarter: l.nextQuarter,
      })),
      totals: loans.totals,
    },
    rent: {
      count: rent.count,
      due: rent.due,
      paid: rent.paid,
      outstanding: rent.outstanding,
    },
    festival: festival
      ? {
          name: festival.event.name,
          sum: festival.sum,
          budget: festival.budget,
          lineItemCount: festival.event.lineItems.length,
        }
      : null,
  };
}

/** One snapshot per request; used for layout hydration only. */
export const getAppSnapshot = cache(buildAppSnapshotUncached);

/** Uncached build for API manual refresh. */
export async function buildAppSnapshot(): Promise<AppSnapshot> {
  return buildAppSnapshotUncached();
}