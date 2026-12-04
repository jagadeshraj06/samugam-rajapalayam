"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import type { PaymentMode } from "@/generated/prisma/client";
import { fail, ok, type ActionResult } from "@/lib/action-result";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { toDecimal } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import {
  formatReceiptNumber,
  nextReceiptNumber,
} from "@/lib/receipt-number";
import {
  generateAssessmentsSchema,
  taxCampaignSchema,
  taxPaymentSchema,
  type GenerateAssessmentsInput,
  type TaxCampaignInput,
  type TaxPaymentInput,
} from "@/lib/validations/tax";

function moneyString(value: unknown): string {
  return toDecimal(value as string | number).toFixed(2);
}

function optionalMoneyString(
  value: unknown
): string | null {
  if (value == null || value === "") return null;
  return moneyString(value);
}

async function ensureSettings(tx: Prisma.TransactionClient) {
  const existing = await tx.settings.findFirst({
    orderBy: { updatedAt: "desc" },
  });
  if (existing) return existing;
  return tx.settings.create({ data: {} });
}

function revalidateTax(campaignId?: string) {
  revalidatePath("/tax");
  revalidatePath("/pending");
  revalidatePath("/");
  if (campaignId) revalidatePath(`/tax/${campaignId}`);
}

export async function listCampaigns() {
  await requirePermission("tax:read");

  const campaigns = await prisma.taxCampaign.findMany({
    orderBy: [{ isActive: "desc" }, { financialYear: "desc" }, { createdAt: "desc" }],
    include: {
      _count: { select: { assessments: true, payments: true } },
    },
  });

  return campaigns;
}

export async function getCampaign(campaignId: string) {
  await requirePermission("tax:read");

  return prisma.taxCampaign.findUnique({
    where: { id: campaignId },
  });
}

export async function createCampaign(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requirePermission("tax:write");
    const parsed = taxCampaignSchema.safeParse(input);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid campaign");
    }

    const data = parsed.data;
    const campaign = await prisma.taxCampaign.create({
      data: {
        name: data.name,
        financialYear: data.financialYear,
        standardAmount: moneyString(data.standardAmount),
        halfAmount: optionalMoneyString(data.halfAmount),
        startsOn: data.startsOn,
        endsOn: data.endsOn,
        isActive: data.isActive,
      },
    });

    await writeAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "TaxCampaign",
      entityId: campaign.id,
      summary: `Created tax campaign ${campaign.name} (${campaign.financialYear})`,
      details: {
        standardAmount: moneyString(data.standardAmount),
        halfAmount: optionalMoneyString(data.halfAmount),
      },
    });

    revalidateTax(campaign.id);
    return ok({ id: campaign.id });
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P2002"
    ) {
      return fail("A campaign with this name and financial year already exists");
    }
    console.error(e);
    return fail(e instanceof Error ? e.message : "Could not create campaign");
  }
}

export async function generateAssessmentsForActiveMembers(
  campaignId: string,
  dueAmount?: GenerateAssessmentsInput["dueAmount"]
): Promise<ActionResult<{ created: number; skipped: number }>> {
  try {
    const user = await requirePermission("tax:write");
    const parsed = generateAssessmentsSchema.safeParse({
      campaignId,
      dueAmount,
    });
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid input");
    }

    const campaign = await prisma.taxCampaign.findUnique({
      where: { id: parsed.data.campaignId },
    });
    if (!campaign) return fail("Campaign not found");

    const amount =
      parsed.data.dueAmount != null && parsed.data.dueAmount !== ""
        ? moneyString(parsed.data.dueAmount)
        : moneyString(campaign.standardAmount);

    const members = await prisma.member.findMany({
      where: {
        deletedAt: null,
        status: "ACTIVE",
        isNonMemberPayer: false,
      },
      select: { id: true },
    });

    const existing = await prisma.taxAssessment.findMany({
      where: { campaignId: campaign.id },
      select: { memberId: true },
    });
    const existingIds = new Set(existing.map((a) => a.memberId));
    const toCreate = members.filter((m) => !existingIds.has(m.id));

    if (toCreate.length > 0) {
      await prisma.taxAssessment.createMany({
        data: toCreate.map((m) => ({
          campaignId: campaign.id,
          memberId: m.id,
          dueAmount: amount,
        })),
      });
    }

    await writeAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "TaxAssessment",
      entityId: campaign.id,
      summary: `Generated ${toCreate.length} assessments for ${campaign.name}`,
      details: {
        created: toCreate.length,
        skipped: members.length - toCreate.length,
        dueAmount: amount,
      },
    });

    revalidateTax(campaign.id);
    return ok({
      created: toCreate.length,
      skipped: members.length - toCreate.length,
    });
  } catch (e) {
    console.error(e);
    return fail(
      e instanceof Error ? e.message : "Could not generate assessments"
    );
  }
}

export async function recordTaxPayment(
  input: unknown
): Promise<ActionResult<{ paymentId: string; receiptNumber: string }>> {
  try {
    const user = await requirePermission("tax:write");
    const parsed = taxPaymentSchema.safeParse(input);
    if (!parsed.success) {
      return fail(parsed.error.issues[0]?.message ?? "Invalid payment");
    }

    const data = parsed.data;
    const campaign = await prisma.taxCampaign.findUnique({
      where: { id: data.campaignId },
    });
    if (!campaign) return fail("Campaign not found");

    let payerName = data.payerName?.trim() || "";
    if (data.memberId) {
      const member = await prisma.member.findFirst({
        where: { id: data.memberId, deletedAt: null },
      });
      if (!member) return fail("Member not found");
      if (!payerName) payerName = member.name;
    }
    if (!payerName) return fail("Select a member or enter a payer name");

    const amount = moneyString(data.amount);
    const mode = data.mode as PaymentMode;

    const result = await prisma.$transaction(async (tx) => {
      const settings = await ensureSettings(tx);
      const number = settings.nextReceiptNumber;
      const prefix = settings.receiptPrefix || "R";
      const fullNumber = formatReceiptNumber(prefix, number);

      await tx.settings.update({
        where: { id: settings.id },
        data: { nextReceiptNumber: nextReceiptNumber(number) },
      });

      const receipt = await tx.receipt.create({
        data: {
          number,
          prefix,
          fullNumber,
          issuedOn: data.paidOn,
          payerName,
          amount,
          purpose: `${campaign.name} ${campaign.financialYear}`,
          mode,
        },
      });

      const payment = await tx.taxPayment.create({
        data: {
          campaignId: data.campaignId,
          memberId: data.memberId,
          payerName,
          amount,
          paidOn: data.paidOn,
          mode,
          remark: data.remark?.trim() || null,
          receiptId: receipt.id,
        },
      });

      return { payment, receipt };
    });

    await writeAuditLog({
      userId: user.id,
      action: "CREATE",
      entityType: "TaxPayment",
      entityId: result.payment.id,
      summary: `Tax payment ${formatAuditAmount(amount)} from ${payerName} (${result.receipt.fullNumber})`,
      details: {
        campaignId: data.campaignId,
        amount,
        mode,
        receiptNumber: result.receipt.fullNumber,
      },
    });

    revalidateTax(data.campaignId);
    return ok({
      paymentId: result.payment.id,
      receiptNumber: result.receipt.fullNumber,
    });
  } catch (e) {
    console.error(e);
    return fail(e instanceof Error ? e.message : "Could not record payment");
  }
}

function formatAuditAmount(amount: string) {
  return `₹${amount}`;
}

export async function listPayments(campaignId?: string) {
  await requirePermission("tax:read");

  return prisma.taxPayment.findMany({
    where: campaignId ? { campaignId } : undefined,
    orderBy: [{ paidOn: "desc" }, { createdAt: "desc" }],
    include: {
      member: { select: { id: true, name: true, memberNo: true } },
      receipt: { select: { id: true, fullNumber: true } },
      campaign: { select: { id: true, name: true, financialYear: true } },
    },
  });
}

export type CampaignSummary = {
  campaignId: string;
  totalDue: string;
  totalPaid: string;
  totalPending: string;
  assessmentCount: number;
  paymentCount: number;
  pendingMemberCount: number;
};

export async function getCampaignSummary(
  campaignId: string
): Promise<CampaignSummary> {
  await requirePermission("tax:read");

  const [assessments, payments] = await Promise.all([
    prisma.taxAssessment.findMany({
      where: {
        campaignId,
        member: { deletedAt: null },
      },
      select: {
        memberId: true,
        dueAmount: true,
      },
    }),
    prisma.taxPayment.findMany({
      where: { campaignId },
      select: {
        memberId: true,
        amount: true,
      },
    }),
  ]);

  let totalDue = toDecimal(0);
  const paidByMember = new Map<string, ReturnType<typeof toDecimal>>();
  let totalPaid = toDecimal(0);

  for (const p of payments) {
    const amt = toDecimal(p.amount.toString());
    totalPaid = totalPaid.plus(amt);
    if (p.memberId) {
      paidByMember.set(
        p.memberId,
        (paidByMember.get(p.memberId) ?? toDecimal(0)).plus(amt)
      );
    }
  }

  let pendingMemberCount = 0;
  for (const a of assessments) {
    const due = toDecimal(a.dueAmount.toString());
    totalDue = totalDue.plus(due);
    const paid = paidByMember.get(a.memberId) ?? toDecimal(0);
    if (due.minus(paid).greaterThan(0)) {
      pendingMemberCount += 1;
    }
  }

  const totalPending = totalDue.minus(totalPaid);
  return {
    campaignId,
    totalDue: totalDue.toFixed(2),
    totalPaid: totalPaid.toFixed(2),
    totalPending: (totalPending.isNegative() ? toDecimal(0) : totalPending).toFixed(
      2
    ),
    assessmentCount: assessments.length,
    paymentCount: payments.length,
    pendingMemberCount,
  };
}

export type AssessmentRow = {
  id: string;
  memberId: string;
  memberName: string;
  memberNo: number | null;
  dueAmount: string;
  paidAmount: string;
  pendingAmount: string;
  note: string | null;
};

export async function listAssessmentsWithBalances(
  campaignId: string
): Promise<AssessmentRow[]> {
  await requirePermission("tax:read");

  const [assessments, payments] = await Promise.all([
    prisma.taxAssessment.findMany({
      where: {
        campaignId,
        member: { deletedAt: null },
      },
      include: {
        member: {
          select: { id: true, name: true, memberNo: true },
        },
      },
      orderBy: { member: { name: "asc" } },
    }),
    prisma.taxPayment.findMany({
      where: { campaignId, memberId: { not: null } },
      select: { memberId: true, amount: true },
    }),
  ]);

  const paidByMember = new Map<string, ReturnType<typeof toDecimal>>();
  for (const p of payments) {
    if (!p.memberId) continue;
    paidByMember.set(
      p.memberId,
      (paidByMember.get(p.memberId) ?? toDecimal(0)).plus(
        toDecimal(p.amount.toString())
      )
    );
  }

  return assessments.map((a) => {
    const due = toDecimal(a.dueAmount.toString());
    const paid = paidByMember.get(a.memberId) ?? toDecimal(0);
    const pending = due.minus(paid);
    return {
      id: a.id,
      memberId: a.memberId,
      memberName: a.member.name,
      memberNo: a.member.memberNo,
      dueAmount: due.toFixed(2),
      paidAmount: paid.toFixed(2),
      pendingAmount: (pending.isNegative() ? toDecimal(0) : pending).toFixed(2),
      note: a.note,
    };
  });
}

export type PendingRow = {
  campaignId: string;
  campaignName: string;
  financialYear: string;
  memberId: string;
  memberName: string;
  memberNo: number | null;
  dueAmount: string;
  paidAmount: string;
  pendingAmount: string;
};

/** Pending = dueAmount − sum(payments); never typed. Soft-deleted excluded. */
export async function listPendingForActiveCampaigns(): Promise<PendingRow[]> {
  await requirePermission("tax:read");

  const campaigns = await prisma.taxCampaign.findMany({
    where: { isActive: true },
    orderBy: [{ financialYear: "desc" }, { name: "asc" }],
  });

  if (campaigns.length === 0) return [];

  const campaignIds = campaigns.map((c) => c.id);
  const [assessments, payments] = await Promise.all([
    prisma.taxAssessment.findMany({
      where: {
        campaignId: { in: campaignIds },
        member: { deletedAt: null },
      },
      include: {
        member: {
          select: { id: true, name: true, memberNo: true, deletedAt: true },
        },
        campaign: {
          select: { id: true, name: true, financialYear: true },
        },
      },
    }),
    prisma.taxPayment.findMany({
      where: {
        campaignId: { in: campaignIds },
        memberId: { not: null },
      },
      select: { campaignId: true, memberId: true, amount: true },
    }),
  ]);

  const paidKey = (campaignId: string, memberId: string) =>
    `${campaignId}:${memberId}`;
  const paidMap = new Map<string, ReturnType<typeof toDecimal>>();
  for (const p of payments) {
    if (!p.memberId) continue;
    const key = paidKey(p.campaignId, p.memberId);
    paidMap.set(
      key,
      (paidMap.get(key) ?? toDecimal(0)).plus(toDecimal(p.amount.toString()))
    );
  }

  const rows: PendingRow[] = [];
  for (const a of assessments) {
    if (a.member.deletedAt) continue;
    const due = toDecimal(a.dueAmount.toString());
    const paid = paidMap.get(paidKey(a.campaignId, a.memberId)) ?? toDecimal(0);
    const pending = due.minus(paid);
    if (!pending.greaterThan(0)) continue;
    rows.push({
      campaignId: a.campaign.id,
      campaignName: a.campaign.name,
      financialYear: a.campaign.financialYear,
      memberId: a.memberId,
      memberName: a.member.name,
      memberNo: a.member.memberNo,
      dueAmount: due.toFixed(2),
      paidAmount: paid.toFixed(2),
      pendingAmount: pending.toFixed(2),
    });
  }

  rows.sort((a, b) => {
    const fy = b.financialYear.localeCompare(a.financialYear);
    if (fy !== 0) return fy;
    const camp = a.campaignName.localeCompare(b.campaignName, "ta");
    if (camp !== 0) return camp;
    return a.memberName.localeCompare(b.memberName, "ta");
  });

  return rows;
}

export async function listActiveMembersForSelect() {
  await requirePermission("tax:read");

  return prisma.member.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    select: { id: true, name: true, memberNo: true },
    orderBy: { name: "asc" },
  });
}

export type TaxFormState = {
  error?: string;
  success?: string;
};

export async function createCampaignAction(
  _prev: TaxFormState,
  formData: FormData
): Promise<TaxFormState> {
  const result = await createCampaign({
    name: String(formData.get("name") || ""),
    financialYear: String(formData.get("financialYear") || ""),
    standardAmount: String(formData.get("standardAmount") || ""),
    halfAmount: String(formData.get("halfAmount") || ""),
    startsOn: String(formData.get("startsOn") || "") || null,
    endsOn: String(formData.get("endsOn") || "") || null,
    isActive: formData.get("isActive") !== "false",
  });
  if (!result.ok) return { error: result.error };
  return { success: "Campaign created." };
}

export async function generateAssessmentsAction(
  _prev: TaxFormState,
  formData: FormData
): Promise<TaxFormState> {
  const campaignId = String(formData.get("campaignId") || "");
  const dueRaw = String(formData.get("dueAmount") || "").trim();
  const result = await generateAssessmentsForActiveMembers(
    campaignId,
    dueRaw || undefined
  );
  if (!result.ok) return { error: result.error };
  const { created, skipped } = result.data!;
  return {
    success: `Generated ${created} assessment${created === 1 ? "" : "s"}${
      skipped ? ` (${skipped} already existed)` : ""
    }.`,
  };
}

export async function recordTaxPaymentAction(
  _prev: TaxFormState,
  formData: FormData
): Promise<TaxFormState> {
  const result = await recordTaxPayment({
    campaignId: String(formData.get("campaignId") || ""),
    memberId: String(formData.get("memberId") || ""),
    payerName: String(formData.get("payerName") || ""),
    amount: String(formData.get("amount") || ""),
    paidOn: String(formData.get("paidOn") || ""),
    mode: String(formData.get("mode") || "CASH"),
    remark: String(formData.get("remark") || ""),
  });
  if (!result.ok) return { error: result.error };
  return {
    success: `Payment recorded · receipt ${result.data!.receiptNumber}`,
  };
}
