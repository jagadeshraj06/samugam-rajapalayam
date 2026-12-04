import type { DueStatus } from "@/lib/dues-status";

export type TaxBoardStatusFilter =
  | DueStatus
  | "ALL"
  | "OPEN";

export type TaxBoardRowClient = {
  dueId: string;
  memberId: string;
  displayId: string;
  name: string;
  phone: string | null;
  remark: string | null;
  taxCategory: string | null;
  amountPaise: string;
  collectedPaise: string;
  outstandingPaise: string;
  status: DueStatus;
};

function outstandingPositive(paise: string): boolean {
  return BigInt(paise) > 0n;
}

export function searchTaxRows(rows: TaxBoardRowClient[], q?: string) {
  const term = q?.trim().toLowerCase();
  if (!term) return rows;
  return rows.filter(
    (r) =>
      r.name.toLowerCase().includes(term) ||
      r.displayId.toLowerCase().includes(term) ||
      (r.phone ?? "").includes(term) ||
      (r.remark ?? "").toLowerCase().includes(term)
  );
}

export function filterTaxRowsByStatus(
  rows: TaxBoardRowClient[],
  status: TaxBoardStatusFilter
) {
  if (status === "ALL") return rows;
  if (status === "OPEN") {
    return rows.filter((r) => outstandingPositive(r.outstandingPaise));
  }
  return rows.filter((r) => r.status === status);
}

export function computeTaxFilterCounts(rows: TaxBoardRowClient[]) {
  return {
    all: rows.length,
    open: rows.filter((r) => outstandingPositive(r.outstandingPaise)).length,
    pending: rows.filter((r) => r.status === "PENDING").length,
    partial: rows.filter((r) => r.status === "PARTIAL").length,
    paid: rows.filter(
      (r) => r.status === "PAID" || r.status === "WAIVED"
    ).length,
    overdue: rows.filter((r) => r.status === "OVERDUE").length,
  };
}