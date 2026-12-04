"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordTaxPaymentFinance } from "@/lib/finance/record-tax-payment";
import { rupeesToPaise } from "@/lib/money-paise";

export type PaymentFormState = {
  error?: string;
  success?: string;
  receiptId?: string;
  receiptNumber?: string;
};

const schema = z.object({
  memberId: z.string().min(1),
  amount: z.string().min(1),
  paidOn: z.string().min(1),
  mode: z.enum(["CASH", "BANK", "UPI", "CHEQUE", "OTHER"]),
  dueId: z.string().optional(),
  remark: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

export async function recordPaymentAction(
  _prev: PaymentFormState,
  formData: FormData
): Promise<PaymentFormState> {
  const parsed = schema.safeParse({
    memberId: formData.get("memberId"),
    amount: formData.get("amount"),
    paidOn: formData.get("paidOn"),
    mode: formData.get("mode") || "CASH",
    dueId: String(formData.get("dueId") || "") || undefined,
    remark: String(formData.get("remark") || ""),
    idempotencyKey: String(formData.get("idempotencyKey") || "") || undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid payment" };
  }

  let amountPaise: bigint;
  try {
    amountPaise = rupeesToPaise(parsed.data.amount);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Invalid amount" };
  }

  const result = await recordTaxPaymentFinance({
    memberId: parsed.data.memberId,
    amountPaise,
    paidOn: new Date(parsed.data.paidOn),
    mode: parsed.data.mode,
    dueId: parsed.data.dueId,
    remark: parsed.data.remark,
    idempotencyKey: parsed.data.idempotencyKey,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath(`/members/${parsed.data.memberId}`);
  revalidatePath("/members");
  revalidatePath("/pending");
  revalidatePath("/tax");
  revalidatePath("/ledger");
  revalidatePath("/");
  revalidatePath("/reports");

  return {
    success: `Payment saved · receipt ${result.data!.receiptNumber}`,
    receiptId: result.data!.receiptId,
    receiptNumber: result.data!.receiptNumber,
  };
}
