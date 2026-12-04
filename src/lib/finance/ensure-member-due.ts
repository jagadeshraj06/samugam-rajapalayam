import "server-only";

import type { TaxCategory } from "@/generated/prisma/client";
import { ensureFinanceBootstrap } from "@/lib/finance/bootstrap";
import type { Paise } from "@/lib/money-paise";
import { prisma } from "@/lib/prisma";

export function amountForCategory(input: {
  category: TaxCategory;
  standardPaise: Paise;
  halfPaise: Paise;
  customPaise?: Paise | null;
}): { amountPaise: Paise; waivedPaise: Paise; waiveReason: string | null } {
  switch (input.category) {
    case "STANDARD":
      return {
        amountPaise: input.standardPaise,
        waivedPaise: 0n,
        waiveReason: null,
      };
    case "HALF":
      return {
        amountPaise: input.halfPaise,
        waivedPaise: 0n,
        waiveReason: null,
      };
    case "CUSTOM":
      return {
        amountPaise: input.customPaise ?? 0n,
        waivedPaise: 0n,
        waiveReason: null,
      };
    case "EXEMPT":
      return {
        amountPaise: input.standardPaise,
        waivedPaise: input.standardPaise,
        waiveReason: "Exempt",
      };
  }
}

/** Create open-year TAX due if missing. Idempotent via unique (member, year, kind). */
export async function ensureMemberTaxDue(input: {
  memberId: string;
  taxCategory: TaxCategory;
  taxCustomPaise?: Paise | null;
  exemptReason?: string | null;
  createdById?: string | null;
}) {
  const { settings, campaign } = await ensureFinanceBootstrap();
  const amounts = amountForCategory({
    category: input.taxCategory,
    standardPaise: settings.taxStandardPaise,
    halfPaise: settings.taxHalfPaise,
    customPaise: input.taxCustomPaise,
  });

  if (input.taxCategory === "CUSTOM" && (!input.taxCustomPaise || input.taxCustomPaise <= 0n)) {
    throw new Error("Enter a custom tax amount");
  }
  if (input.taxCategory === "EXEMPT" && !input.exemptReason?.trim()) {
    throw new Error("Exempt requires a reason");
  }

  const existing = await prisma.taxDue.findUnique({
    where: {
      memberId_taxYear_kind: {
        memberId: input.memberId,
        taxYear: campaign.financialYear,
        kind: "TAX",
      },
    },
  });
  if (existing) return existing;

  return prisma.taxDue.create({
    data: {
      memberId: input.memberId,
      campaignId: campaign.id,
      taxYear: campaign.financialYear,
      kind: "TAX",
      amountPaise: amounts.amountPaise,
      waivedPaise: amounts.waivedPaise,
      waiveReason:
        input.taxCategory === "EXEMPT"
          ? input.exemptReason?.trim() || "Exempt"
          : amounts.waiveReason,
      waivedAt: amounts.waivedPaise > 0n ? new Date() : null,
      waivedById: amounts.waivedPaise > 0n ? input.createdById ?? null : null,
      note: null,
      createdById: input.createdById ?? null,
    },
  });
}
