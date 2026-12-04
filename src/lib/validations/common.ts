import { z } from "zod";

/** Shared Zod pieces for server actions (expanded per module). */
export const optionalPhoneSchema = z
  .string()
  .trim()
  .max(20)
  .optional()
  .or(z.literal(""));

export const tamilFriendlyNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a name")
  .max(200);

export const moneySchema = z
  .union([z.string(), z.number()])
  .refine((v) => {
    const n = typeof v === "number" ? v : Number(String(v).replace(/[₹,\s]/g, ""));
    return Number.isFinite(n) && n >= 0;
  }, "Enter a valid amount");
