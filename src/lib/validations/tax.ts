import { z } from "zod";
import { moneySchema, tamilFriendlyNameSchema } from "./common";

const paymentModeSchema = z.enum(["CASH", "BANK", "UPI", "CHEQUE", "OTHER"]);

const optionalDateSchema = z
  .union([z.string(), z.date(), z.null(), z.undefined()])
  .transform((v) => {
    if (v == null || v === "") return null;
    const d = v instanceof Date ? v : new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  });

export const taxCampaignSchema = z.object({
  name: tamilFriendlyNameSchema,
  financialYear: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}$/, "Use FY format like 2026-27"),
  standardAmount: moneySchema,
  halfAmount: z.union([moneySchema, z.literal(""), z.null()]).optional(),
  startsOn: optionalDateSchema,
  endsOn: optionalDateSchema,
  isActive: z.coerce.boolean().default(true),
});

export type TaxCampaignInput = z.infer<typeof taxCampaignSchema>;

export const generateAssessmentsSchema = z.object({
  campaignId: z.string().min(1),
  dueAmount: z.union([moneySchema, z.literal(""), z.null()]).optional(),
});

export type GenerateAssessmentsInput = z.infer<typeof generateAssessmentsSchema>;

export const taxPaymentSchema = z
  .object({
    campaignId: z.string().min(1),
    memberId: z
      .string()
      .trim()
      .optional()
      .nullable()
      .or(z.literal(""))
      .transform((v) => (v ? v : null)),
    payerName: z.string().trim().max(200).optional().or(z.literal("")),
    amount: moneySchema,
    paidOn: z.union([z.string(), z.date()]).transform((v) => {
      const d = v instanceof Date ? v : new Date(v);
      if (Number.isNaN(d.getTime())) {
        throw new Error("Enter a valid payment date");
      }
      return d;
    }),
    mode: paymentModeSchema.default("CASH"),
    remark: z.string().trim().max(500).optional().nullable().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (!data.memberId && !data.payerName?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["payerName"],
        message: "Select a member or enter a payer name",
      });
    }
  });

export type TaxPaymentInput = z.infer<typeof taxPaymentSchema>;
