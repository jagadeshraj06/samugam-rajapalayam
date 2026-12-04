"use server";

import { revalidatePath } from "next/cache";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { calcDueStatus } from "@/lib/dues-status";
import { amountForCategory } from "@/lib/finance/ensure-member-due";
import { ensureFinanceBootstrap } from "@/lib/finance/bootstrap";
import { recordTaxPaymentFinance } from "@/lib/finance/record-tax-payment";
import { duePendingPaise } from "@/lib/money-paise";
import { prisma } from "@/lib/prisma";

/** Generate open-year TAX dues for all active members missing one. Idempotent. */
export async function generateMissingDuesAction() {
  const user = await requirePermission("tax:write");
  const { campaign, settings } = await ensureFinanceBootstrap();

  const members = await prisma.member.findMany({
    where: {
      deletedAt: null,
      isNonMemberPayer: false,
      status: "ACTIVE",
      taxDues: { none: { campaignId: campaign.id, kind: "TAX" } },
    },
  });

  let created = 0;
  for (const m of members) {
    const category = m.taxCategory ?? "STANDARD";
    const amounts = amountForCategory({
      category,
      standardPaise: settings.taxStandardPaise,
      halfPaise: settings.taxHalfPaise,
      customPaise: m.taxCustomPaise,
    });
    try {
      await prisma.taxDue.create({
        data: {
          memberId: m.id,
          campaignId: campaign.id,
          taxYear: campaign.financialYear,
          kind: "TAX",
          amountPaise: amounts.amountPaise,
          waivedPaise: amounts.waivedPaise,
          waiveReason:
            category === "EXEMPT"
              ? m.exemptReason || "Exempt"
              : amounts.waiveReason,
          waivedAt: amounts.waivedPaise > 0n ? new Date() : null,
          createdById: user.id,
        },
      });
      created += 1;
    } catch {
      // unique race — skip
    }
  }

  if (!campaign.duesGeneratedAt) {
    await prisma.taxCampaign.update({
      where: { id: campaign.id },
      data: { duesGeneratedAt: new Date() },
    });
  }

  await writeAuditLog({
    userId: null,
    action: "CREATE",
    entityType: "TaxDue",
    entityId: campaign.id,
    summary: `Generated ${created} tax dues for ${campaign.financialYear}`,
    details: { created, skipped: members.length - created, actorId: user.id },
  }).catch(() => undefined);

  revalidatePath("/tax");
  revalidatePath("/pending");
  revalidatePath("/members");
  revalidatePath("/");
}

export type SetDueStatusTarget = "PENDING" | "PAID" | "WAIVED";

export type SetDueStatusResult = { error?: string; success?: string };

/** Office override for this year's tax line (creates receipt when marking paid). */
export async function setDueStatusAction(input: {
  dueId: string;
  target: SetDueStatusTarget;
}): Promise<SetDueStatusResult> {
  const user = await requirePermission("tax:write");

  const due = await prisma.taxDue.findFirst({
    where: { id: input.dueId },
    include: {
      member: { select: { id: true, deletedAt: true, status: true } },
      allocations: {
        include: { payment: { select: { voidedAt: true } } },
      },
    },
  });
  if (!due || due.member.deletedAt) {
    return { error: "Due not found." };
  }
  if (due.member.status !== "ACTIVE") {
    return { error: "Member is not active." };
  }

  const allocatedPaise = due.allocations
    .filter((a) => !a.payment.voidedAt)
    .reduce((s, a) => s + a.amountPaise, 0n);

  const outstanding = duePendingPaise({
    amountPaise: due.amountPaise,
    waivedPaise: due.waivedPaise,
    allocatedPaise,
  });

  const current = calcDueStatus({
    amountPaise: due.amountPaise,
    waivedPaise: due.waivedPaise,
    allocatedPaise,
  }).status;

  const target = input.target;
  if (target === "PAID" && (current === "PAID" || outstanding === 0n)) {
    return { success: "Already paid." };
  }
  if (target === "WAIVED" && current === "WAIVED") {
    return { success: "Already waived." };
  }
  if (
    target === "PENDING" &&
    current === "PENDING" &&
    due.waivedPaise === 0n
  ) {
    return { success: "Already pending." };
  }

  try {
    if (target === "PENDING") {
      if (allocatedPaise > 0n) {
        return {
          error:
            "Cannot set to pending while payments are on record. Void the receipt or use Collect to adjust.",
        };
      }
      await prisma.taxDue.update({
        where: { id: due.id },
        data: {
          waivedPaise: 0n,
          waiveReason: null,
          waivedAt: null,
          waivedById: null,
        },
      });
    } else if (target === "WAIVED") {
      const waiveRemainder = due.amountPaise - allocatedPaise;
      if (waiveRemainder <= 0n) {
        return { error: "Nothing left to waive." };
      }
      await prisma.taxDue.update({
        where: { id: due.id },
        data: {
          waivedPaise: allocatedPaise + waiveRemainder,
          waiveReason: "Waived in register",
          waivedAt: new Date(),
          waivedById: user.id,
        },
      });
    } else if (target === "PAID") {
      if (outstanding <= 0n) {
        return { success: "Already paid." };
      }
      const paid = await recordTaxPaymentFinance({
        memberId: due.member.id,
        dueId: due.id,
        amountPaise: outstanding,
        paidOn: new Date(),
        mode: "CASH",
        remark: "Marked paid in register",
      });
      if (!paid.ok) {
        return { error: paid.error };
      }
    }
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Could not update status.",
    };
  }

  await writeAuditLog({
    userId: user.id,
    action: "UPDATE",
    entityType: "TaxDue",
    entityId: due.id,
    summary: `Tax status set to ${target} · member ${due.memberId}`,
    details: { target, previous: current, actorId: user.id },
  }).catch(() => undefined);

  revalidatePath("/tax");
  revalidatePath("/pending");
  revalidatePath("/members");
  revalidatePath(`/members/${due.member.id}`);
  revalidatePath("/reports");
  revalidatePath("/");

  return { success: "Status updated." };
}
