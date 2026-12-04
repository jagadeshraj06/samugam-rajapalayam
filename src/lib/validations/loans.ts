import { z } from "zod";
import { moneySchema, tamilFriendlyNameSchema } from "./common";

const positiveMoney = moneySchema.refine((v) => {
  const n = typeof v === "number" ? v : Number(String(v).replace(/[₹,\s]/g, ""));
  return n > 0;
}, "Amount must be greater than zero");

export const createLoanSchema = z.object({
  borrowerName: tamilFriendlyNameSchema,
  borrowerId: z.string().optional().or(z.literal("")),
  principal: positiveMoney,
  startDate: z.string().min(1, "Start date required"),
  remark: z.string().trim().max(500).optional().or(z.literal("")),
});

export const loanRepaymentSchema = z.object({
  loanId: z.string().min(1),
  amount: positiveMoney,
  target: z.enum(["PRINCIPAL", "INTEREST"]),
  paidOn: z.string().min(1, "Payment date required"),
  mode: z.enum(["CASH", "BANK", "UPI", "CHEQUE", "OTHER"]).default("CASH"),
  remark: z.string().trim().max(500).optional().or(z.literal("")),
});

export type CreateLoanInput = z.infer<typeof createLoanSchema>;
export type LoanRepaymentInput = z.infer<typeof loanRepaymentSchema>;
