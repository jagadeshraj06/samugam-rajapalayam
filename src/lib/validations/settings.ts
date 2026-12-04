import { z } from "zod";

export const settingsFormSchema = z.object({
  communityName: z.string().trim().min(1, "Enter the community name").max(200),
  communityNameEn: z.string().trim().max(200).optional().or(z.literal("")),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  contactPhone: z.string().trim().max(30).optional().or(z.literal("")),
  contactEmail: z.string().trim().max(120).optional().or(z.literal("")),
  logoUrl: z.string().trim().max(500).optional().or(z.literal("")),
  signatureUrl: z.string().trim().max(500).optional().or(z.literal("")),
  receiptPrefix: z.string().trim().min(1).max(10),
  expenseVoucherPrefix: z.string().trim().min(1).max(10),
  /** UI enters percent e.g. 2.5 → stored as 0.025 */
  interestRateMonthlyPercent: z.coerce.number().min(0).max(100),
  interestPostMonths: z.coerce.number().int().min(1).max(12),
  backupFrequency: z.string().trim().min(1).max(30),
  backupTime: z.string().trim().min(1).max(10),
  backupRetainDays: z.coerce.number().int().min(1).max(3650),
  /** Death-fund amount added per active member when someone is marked deceased */
  deathContributionRupees: z.coerce.number().min(0).max(1_000_000),
});

export type SettingsFormInput = z.infer<typeof settingsFormSchema>;
