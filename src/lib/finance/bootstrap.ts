import "server-only";

import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { financialYearLabel } from "@/lib/fy";

/** Ensure settings, active tax campaign, and tax ledger category exist. */
export const ensureFinanceBootstrap = cache(async function ensureFinanceBootstrap() {
  let settings = await prisma.settings.findFirst({
    orderBy: { updatedAt: "desc" },
  });
  if (!settings) {
    settings = await prisma.settings.create({
      data: {
        taxStandardPaise: 130000n,
        taxHalfPaise: 65000n,
        receiptPrefix: "R",
        nextReceiptNumber: 1,
      },
    });
  }

  let campaign = await prisma.taxCampaign.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
  });
  if (!campaign) {
    const fy = financialYearLabel();
    try {
      campaign = await prisma.taxCampaign.create({
        data: {
          name: `${fy} பொங்கல் வரி`,
          financialYear: fy,
          standardAmount: "1300.00",
          halfAmount: "650.00",
          standardPaise: settings.taxStandardPaise,
          halfPaise: settings.taxHalfPaise,
          isActive: true,
          startsOn: new Date(),
        },
      });
    } catch {
      campaign = await prisma.taxCampaign.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: "desc" },
      });
      if (!campaign) throw new Error("Could not create tax campaign");
    }
  } else if (campaign.standardPaise == null) {
    campaign = await prisma.taxCampaign.update({
      where: { id: campaign.id },
      data: {
        standardPaise: settings.taxStandardPaise,
        halfPaise: settings.taxHalfPaise,
      },
    });
  }

  let taxCategory = await prisma.ledgerCategory.findFirst({
    where: { name: "Tax / Pongal" },
  });
  if (!taxCategory) {
    taxCategory = await prisma.ledgerCategory.create({
      data: {
        name: "Tax / Pongal",
        nameTamil: "வரி / பொங்கல்",
        isSystem: true,
      },
    });
  }

  return { settings, campaign, taxCategory };
});
