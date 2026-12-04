import "server-only";

import { prisma } from "@/lib/prisma";
import {
  formatReceiptNumber,
  nextReceiptNumber,
} from "@/lib/receipt-number";

export { formatReceiptNumber, nextReceiptNumber };

export async function issueReceipt(input: {
  payerName: string;
  amount: number | string;
  purpose?: string;
  mode?: "CASH" | "BANK" | "UPI" | "CHEQUE" | "OTHER";
  issuedOn?: Date;
}) {
  return prisma.$transaction(async (tx) => {
    const settings = await tx.settings.findFirst();
    if (!settings) throw new Error("Settings not configured");

    const prefix = settings.receiptPrefix || "R";
    const number = settings.nextReceiptNumber;
    const fullNumber = formatReceiptNumber(prefix, number);

    const receipt = await tx.receipt.create({
      data: {
        number,
        prefix,
        fullNumber,
        issuedOn: input.issuedOn ?? new Date(),
        payerName: input.payerName,
        amount: input.amount,
        purpose: input.purpose,
        mode: input.mode ?? "CASH",
      },
    });

    await tx.settings.update({
      where: { id: settings.id },
      data: { nextReceiptNumber: nextReceiptNumber(number) },
    });

    return receipt;
  });
}
