import "server-only";

import type { Paise } from "@/lib/money-paise";
import { prisma } from "@/lib/prisma";

export function deathDueTaxYear(deceasedMemberId: string): string {
  return `DEATH/${deceasedMemberId}`;
}

export function isDeathFundDue(taxYear: string, kind: string): boolean {
  return kind === "ADJUSTMENT" && taxYear.startsWith("DEATH/");
}

/** One death-fund line per active member for a given deceased member. Idempotent. */
export async function applyDeathFundContributions(input: {
  deceasedMemberId: string;
  deceasedName: string;
  amountPaise: Paise;
  campaignId: string;
  createdById?: string | null;
}): Promise<{ membersCharged: number; amountPaise: Paise }> {
  if (input.amountPaise <= 0n) {
    return { membersCharged: 0, amountPaise: 0n };
  }

  const taxYear = deathDueTaxYear(input.deceasedMemberId);

  const already = await prisma.taxDue.findFirst({
    where: { taxYear, kind: "ADJUSTMENT" },
  });
  if (already) {
    throw new Error("Death fund for this member was already applied.");
  }

  const activeMembers = await prisma.member.findMany({
    where: {
      deletedAt: null,
      isNonMemberPayer: false,
      status: "ACTIVE",
      id: { not: input.deceasedMemberId },
    },
    select: { id: true },
  });

  if (activeMembers.length === 0) {
    return { membersCharged: 0, amountPaise: input.amountPaise };
  }

  await prisma.taxDue.createMany({
    data: activeMembers.map((m) => ({
      memberId: m.id,
      campaignId: input.campaignId,
      taxYear,
      kind: "ADJUSTMENT" as const,
      amountPaise: input.amountPaise,
      note: `மரண நிதம் · ${input.deceasedName}`,
      createdById: input.createdById ?? null,
    })),
  });

  return {
    membersCharged: activeMembers.length,
    amountPaise: input.amountPaise,
  };
}