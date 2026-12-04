import { z } from "zod";
import { moneySchema, tamilFriendlyNameSchema } from "./common";

const positiveMoney = moneySchema.refine((v) => {
  const n = typeof v === "number" ? v : Number(String(v).replace(/[₹,\s]/g, ""));
  return n > 0;
}, "Amount must be greater than zero");

export const createPropertySchema = z.object({
  name: tamilFriendlyNameSchema,
  type: z.enum(["HOUSE", "SHOP", "MEDICAL_SHOP", "CHAVADI", "OTHER"]),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  tenantName: tamilFriendlyNameSchema,
  startDate: z.string().min(1, "Lease start date required"),
  monthlyRent: positiveMoney,
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

export const collectRentSchema = z.object({
  leaseId: z.string().min(1),
  amount: positiveMoney,
  rentMonth: z.string().min(1, "Rent month required"),
  paidOn: z.string().min(1, "Payment date required"),
  mode: z.enum(["CASH", "BANK", "UPI", "CHEQUE", "OTHER"]).default("CASH"),
  remark: z.string().trim().max(500).optional().or(z.literal("")),
});

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
export type CollectRentInput = z.infer<typeof collectRentSchema>;
