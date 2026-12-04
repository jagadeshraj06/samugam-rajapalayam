import "server-only";

import { calcDueStatus } from "@/lib/dues-status";
import type { Paise } from "@/lib/money-paise";
import { prisma } from "@/lib/prisma";

/** Fixed tax year key for legacy / opening balance per member. */
export const OPENING_BALANCE_TAX_YEAR = "OPENING";

export async function upsertOpeningBalanceDue(input: {
  memberId: string;
  amountPaise: Paise;
  note?: string | null;
  createdById?: string | null;
}) {
  if (input.amountPaise < 0n) {
    throw new Error("Opening balance cannot be negative");
  }

  const existing = await prisma.taxDue.findUnique({
    where: {
      memberId_taxYear_kind: {
        memberId: input.memberId,
        taxYear: OPENING_BALANCE_TAX_YEAR,
        kind: "ARREARS",
      },
    },
    include: {
      allocations: {
        include: { payment: { select: { voidedAt: true } } },
      },
    },
  });

  if (existing) {
    const allocatedPaise = existing.allocations
      .filter((a) => !a.payment.voidedAt)
      .reduce((s, a) => s + a.amountPaise, 0n);
    const minPaise = allocatedPaise + existing.waivedPaise;
    if (input.amountPaise < minPaise) {
      throw new Error(
        "Opening balance cannot be less than what is already collected or waived"
      );
    }
    if (input.amountPaise === 0n && allocatedPaise === 0n) {
      await prisma.taxDue.delete({ where: { id: existing.id } });
      return null;
    }
    return prisma.taxDue.update({
      where: { id: existing.id },
      data: {
        amountPaise: input.amountPaise,
        note: input.note?.trim() || existing.note,
      },
    });
  }

  if (input.amountPaise === 0n) return null;

  return prisma.taxDue.create({
    data: {
      memberId: input.memberId,
      campaignId: null,
      taxYear: OPENING_BALANCE_TAX_YEAR,
      kind: "ARREARS",
      amountPaise: input.amountPaise,
      note: input.note?.trim() || "Opening balance",
      createdById: input.createdById ?? null,
    },
  });
}

export function dueRowLabel(taxYear: string, kind: string): string {
  if (taxYear === OPENING_BALANCE_TAX_YEAR && kind === "ARREARS") {
    return "Opening balance";
  }
  if (kind === "ARREARS") return `Arrears · ${taxYear}`;
  if (kind === "TAX") return `Tax · ${taxYear}`;
  return `${kind} · ${taxYear}`;
}

export async function memberOpeningBalanceSummary(memberId: string) {
  const due = await prisma.taxDue.findUnique({
    where: {
      memberId_taxYear_kind: {
        memberId,
        taxYear: OPENING_BALANCE_TAX_YEAR,
        kind: "ARREARS",
      },
    },
    include: {
      allocations: {
        include: { payment: { select: { voidedAt: true } } },
      },
    },
  });
  if (!due) {
    return { amountPaise: 0n, outstandingPaise: 0n, note: null as string | null };
  }
  const allocatedPaise = due.allocations
    .filter((a) => !a.payment.voidedAt)
    .reduce((s, a) => s + a.amountPaise, 0n);
  const { outstandingPaise } = calcDueStatus({
    amountPaise: due.amountPaise,
    waivedPaise: due.waivedPaise,
    allocatedPaise,
  });
  return {
    amountPaise: due.amountPaise,
    outstandingPaise,
    note: due.note,
  };
}