import type { DueStatus } from "@/lib/dues-status";
import type { SerializedMemberProfile } from "@/lib/member-profile-serialize";
import type { TaxBoardRowClient } from "@/lib/tax-board-filter";

export type AppMemberRow = {
  id: string;
  memberNo: number | null;
  name: string;
  status: string;
  phone: string | null;
  remark: string | null;
  dueStatus: DueStatus | null;
  outstandingPaise: string | null;
  openingBalancePaise: string | null;
  taxPaid: boolean;
  /** Current campaign TAX due row — for status editor without loading full profile. */
  currentTaxDueId: string | null;
};

export type AppReceiptRow = {
  id: string;
  fullNumber: string;
  payerName: string;
  purpose: string | null;
  issuedOn: string;
  mode: string;
  amountPaise: string | null;
  amountLegacy: number;
  voidedAt: string | null;
};

export type AppSnapshot = {
  loadedAt: string;
  dashboard: {
    memberCount: number;
    campaignName: string;
    financialYear: string;
    collected: number;
    paidCount: number;
    assessedCount: number;
    pendingDues: number;
    pendingAmount: number;
    ledgerIncome: number;
    ledgerExpense: number;
    loanCount: number;
    loanPrincipal: number;
    loanInterest: number;
    deathContributionRupees: number;
  };
  tax: {
    rows: TaxBoardRowClient[];
    totals: {
      duePaise: string;
      collectedPaise: string;
      outstandingPaise: string;
      paid: number;
      partial: number;
      pending: number;
      memberCount: number;
    };
    openUnpaid: number;
    membersWithoutDue: number;
  };
  members: AppMemberRow[];
  memberProfiles: Record<string, SerializedMemberProfile>;
  receipts: AppReceiptRow[];
  loans: {
    rate: number;
    months: number;
    rows: Array<{
      id: string;
      borrowerName: string;
      principal: number;
      interest: number;
      nextQuarter: number;
    }>;
    totals: { principal: number; interest: number; nextQuarter: number };
  };
  rent: {
    count: number;
    due: number;
    paid: number;
    outstanding: number;
  };
  festival: {
    name: string;
    sum: number;
    budget: number | null;
    lineItemCount: number;
  } | null;
};