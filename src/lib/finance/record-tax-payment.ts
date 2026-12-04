import "server-only";

import { randomUUID } from "node:crypto";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { ensureFinanceBootstrap } from "@/lib/finance/bootstrap";
import { OPENING_BALANCE_TAX_YEAR } from "@/lib/finance/opening-balance";
import { formatReceiptNumber, nextReceiptNumber } from "@/lib/receipt-number";
import { assertPositivePaise, type Paise } from "@/lib/money-paise";
import { prisma } from "@/lib/prisma";
import type { PaymentMode, Prisma } from "@/generated/prisma/client";

export type RecordTaxPaymentInput = {
  memberId: string;
  amountPaise: Paise;
  paidOn: Date;
  mode: PaymentMode;
  /** If omitted, allocate oldest open dues first */
  dueId?: string;
  remark?: string;
  idempotencyKey?: string;
  account?: "CASH_BOOK" | "BANK";
};

export async function recordTaxPaymentFinance(
  input: RecordTaxPaymentInput
): Promise<
  ActionResult<{
    paymentId: string;
    receiptId: string;
    receiptNumber: string;
    advancePaise: string;
    allocatedPaise: string;
  }>
> {
  try {
    const user = await requirePermission("tax:write");
    assertPositivePaise(input.amountPaise);

    const key = input.idempotencyKey?.trim() || randomUUID();

    const existing = await prisma.moneyPayment.findUnique({
      where: { idempotencyKey: key },
      include: { receipt: true },
    });
    if (existing) {
      return ok({
        paymentId: existing.id,
        receiptId: existing.receiptId ?? "",
        receiptNumber: existing.receipt?.fullNumber ?? "",
        advancePaise: "0",
        allocatedPaise: existing.amountPaise.toString(),
      });
    }

    const { settings, campaign, taxCategory } = await ensureFinanceBootstrap();

    const member = await prisma.member.findFirst({
      where: { id: input.memberId, deletedAt: null },
    });
    if (!member) return fail("Member not found");

    const result = await prisma.$transaction(async (tx) => {
      // Lock settings row for receipt number
      const s = await tx.settings.findFirst({
        where: { id: settings.id },
      });
      if (!s) throw new Error("Settings missing");

      const dues = await tx.taxDue.findMany({
        where: {
          memberId: member.id,
          ...(input.dueId ? { id: input.dueId } : {}),
        },
        include: { allocations: true },
        orderBy: [{ effectiveFrom: "asc" }, { createdAt: "asc" }],
      });

      const duesOrdered = [...dues].sort((a, b) => {
        const rank = (d: (typeof dues)[number]) => {
          if (
            d.taxYear === OPENING_BALANCE_TAX_YEAR &&
            d.kind === "ARREARS"
          ) {
            return 0;
          }
          if (d.kind === "ARREARS") return 1;
          return 2;
        };
        const ra = rank(a);
        const rb = rank(b);
        if (ra !== rb) return ra - rb;
        return a.effectiveFrom.getTime() - b.effectiveFrom.getTime();
      });

      const open: { dueId: string; outstanding: bigint }[] = [];
      for (const d of duesOrdered) {
        const liveAlloc = await tx.paymentAllocation.findMany({
          where: {
            dueId: d.id,
            payment: { voidedAt: null },
          },
        });
        const liveSum = liveAlloc.reduce((s, a) => s + a.amountPaise, 0n);
        const outstanding = d.amountPaise - d.waivedPaise - liveSum;
        if (outstanding > 0n) open.push({ dueId: d.id, outstanding });
      }

      if (input.dueId && open.length === 0) {
        throw new Error("Selected due is already paid or waived");
      }

      let remaining = input.amountPaise;
      const allocPlan: { dueId: string; amount: bigint }[] = [];
      for (const row of open) {
        if (remaining <= 0n) break;
        const take = remaining < row.outstanding ? remaining : row.outstanding;
        allocPlan.push({ dueId: row.dueId, amount: take });
        remaining -= take;
      }
      const advancePaise = remaining;
      const allocatedPaise = input.amountPaise - advancePaise;

      const prefix = s.receiptPrefix || "R";
      const number = s.nextReceiptNumber;
      const fullNumber = formatReceiptNumber(prefix, number);

      await tx.settings.update({
        where: { id: s.id },
        data: { nextReceiptNumber: nextReceiptNumber(number) },
      });

      const receipt = await tx.receipt.create({
        data: {
          number,
          prefix,
          fullNumber,
          issuedOn: input.paidOn,
          payerName: member.name,
          memberId: member.id,
          amount: (Number(input.amountPaise) / 100).toFixed(2),
          amountPaise: input.amountPaise,
          purpose: `${campaign.name} · ${campaign.financialYear}`,
          mode: input.mode,
        },
      });

      const payment = await tx.moneyPayment.create({
        data: {
          memberId: member.id,
          partyName: member.name,
          amountPaise: input.amountPaise,
          paidOn: input.paidOn,
          mode: input.mode,
          account: input.account ?? "CASH_BOOK",
          remark:
            input.remark?.trim() ||
            (advancePaise > 0n
              ? `Includes advance ₹${(Number(advancePaise) / 100).toFixed(2)}`
              : null),
          idempotencyKey: key,
          receiptId: receipt.id,
          createdById: user.id,
        },
      });

      for (const a of allocPlan) {
        await tx.paymentAllocation.create({
          data: {
            paymentId: payment.id,
            dueId: a.dueId,
            amountPaise: a.amount,
          },
        });
      }

      // Dual-write legacy tax_payments for existing tax screens
      await tx.taxPayment.create({
        data: {
          campaignId: campaign.id,
          memberId: member.id,
          payerName: member.name,
          amount: (Number(input.amountPaise) / 100).toFixed(2),
          paidOn: input.paidOn,
          mode: input.mode,
          remark: input.remark?.trim() || null,
          receiptId: receipt.id,
          moneyPaymentId: payment.id,
        },
      });

      await tx.ledgerEntry.create({
        data: {
          entryDate: input.paidOn,
          hasNoDate: false,
          partyName: member.name,
          account: input.account ?? "CASH_BOOK",
          categoryId: taxCategory.id,
          remark: `Tax receipt ${fullNumber}`,
          income: (Number(input.amountPaise) / 100).toFixed(2),
          expense: "0",
          amountPaise: input.amountPaise,
          direction: "IN",
          memberId: member.id,
          sourceType: "TAX_PAYMENT",
          sourceId: payment.id,
          moneyPaymentId: payment.id,
          receiptId: receipt.id,
          createdById: user.id,
          idempotencyKey: `ledger:${key}`,
        },
      });

      return {
        payment,
        receipt,
        advancePaise,
        allocatedPaise,
      };
    });

    await writeAuditLog({
      // Unlock session uses a synthetic user id — do not FK to app_users
      userId: null,
      action: "CREATE",
      entityType: "MoneyPayment",
      entityId: result.payment.id,
      summary: `Tax payment ${result.receipt.fullNumber} · ${member.name} · ₹${(Number(input.amountPaise) / 100).toFixed(2)} · by ${user.fullName}`,
      details: {
        actorId: user.id,
        amountPaise: input.amountPaise.toString(),
        advancePaise: result.advancePaise.toString(),
        allocatedPaise: result.allocatedPaise.toString(),
        receiptNumber: result.receipt.fullNumber,
        mode: input.mode,
      } as Prisma.InputJsonValue,
    }).catch((err) => console.error("audit log failed", err));

    return ok({
      paymentId: result.payment.id,
      receiptId: result.receipt.id,
      receiptNumber: result.receipt.fullNumber,
      advancePaise: result.advancePaise.toString(),
      allocatedPaise: result.allocatedPaise.toString(),
    });
  } catch (e) {
    console.error(e);
    return fail(e instanceof Error ? e.message : "Could not record payment");
  }
}
