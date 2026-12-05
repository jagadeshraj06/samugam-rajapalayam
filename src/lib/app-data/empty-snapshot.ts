import type { AppSnapshot } from "@/lib/app-data/types";

/** Placeholder when the DB is unreachable so the shell still renders. */
export function emptyAppSnapshot(): AppSnapshot {
  return {
    loadedAt: "",
    dashboard: {
      memberCount: 0,
      campaignName: "—",
      financialYear: "—",
      collected: 0,
      paidCount: 0,
      assessedCount: 0,
      pendingDues: 0,
      pendingAmount: 0,
      ledgerIncome: 0,
      ledgerExpense: 0,
      loanCount: 0,
      loanPrincipal: 0,
      loanInterest: 0,
      deathContributionRupees: 20,
    },
    tax: {
      rows: [],
      totals: {
        duePaise: "0",
        collectedPaise: "0",
        outstandingPaise: "0",
        paid: 0,
        partial: 0,
        pending: 0,
        memberCount: 0,
      },
      openUnpaid: 0,
      membersWithoutDue: 0,
    },
    members: [],
    memberProfiles: {},
    receipts: [],
    loans: {
      rate: 0.025,
      months: 3,
      rows: [],
      totals: { principal: 0, interest: 0, nextQuarter: 0 },
    },
    rent: { count: 0, due: 0, paid: 0, outstanding: 0 },
    festival: null,
  };
}