import { z } from "zod";
import { moneySchema, tamilFriendlyNameSchema } from "./common";

const positiveMoney = moneySchema.refine((v) => {
  const n = typeof v === "number" ? v : Number(String(v).replace(/[₹,\s]/g, ""));
  return n > 0;
}, "Amount must be greater than zero");

export const createFestivalEventSchema = z.object({
  name: tamilFriendlyNameSchema,
  financialYear: z.string().trim().max(20).optional().or(z.literal("")),
  budget: moneySchema.optional().or(z.literal("")),
  startsOn: z.string().optional().or(z.literal("")),
  endsOn: z.string().optional().or(z.literal("")),
  note: z.string().trim().max(500).optional().or(z.literal("")),
});

export const festivalLineItemSchema = z.object({
  eventId: z.string().min(1),
  vendorName: tamilFriendlyNameSchema,
  description: z.string().trim().max(500).optional().or(z.literal("")),
  amount: positiveMoney,
  isAdvance: z.boolean().default(false),
  linkedItemId: z.string().optional().or(z.literal("")),
  entryDate: z.string().optional().or(z.literal("")),
});

export type CreateFestivalEventInput = z.infer<typeof createFestivalEventSchema>;
export type FestivalLineItemInput = z.infer<typeof festivalLineItemSchema>;
