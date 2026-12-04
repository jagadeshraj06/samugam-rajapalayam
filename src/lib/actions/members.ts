"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission, requireUser } from "@/lib/auth";
import { ensureMemberTaxDue } from "@/lib/finance/ensure-member-due";
import { applyDeathFundContributions } from "@/lib/finance/death-contribution";
import { ensureFinanceBootstrap } from "@/lib/finance/bootstrap";
import { upsertOpeningBalanceDue } from "@/lib/finance/opening-balance";
import { formatPaiseINR } from "@/lib/money-paise";
import { normalizeName } from "@/lib/import/normalize";
import { rupeesToPaise } from "@/lib/money-paise";
import { prisma } from "@/lib/prisma";

const createSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(200),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  remark: z.string().trim().max(200).optional().or(z.literal("")),
  taxCategory: z.enum(["STANDARD", "HALF", "CUSTOM", "EXEMPT"]),
  taxCustomAmount: z.string().optional().or(z.literal("")),
  exemptReason: z.string().optional().or(z.literal("")),
  confirmDuplicate: z.string().optional(),
  openingBalanceAmount: z.string().optional().or(z.literal("")),
  openingBalanceNote: z.string().trim().max(200).optional().or(z.literal("")),
});

export type MemberFormState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string[]>;
  duplicates?: { id: string; name: string; phone: string | null; memberNo: number | null }[];
};

export async function createMemberAction(
  _prev: MemberFormState,
  formData: FormData
): Promise<MemberFormState> {
  const user = await requireUser();
  const parsed = createSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") || "",
    address: formData.get("address") || "",
    remark: formData.get("remark") || "",
    taxCategory: formData.get("taxCategory") || "STANDARD",
    taxCustomAmount: formData.get("taxCustomAmount") || "",
    exemptReason: formData.get("exemptReason") || "",
    confirmDuplicate: formData.get("confirmDuplicate") || "",
    openingBalanceAmount: formData.get("openingBalanceAmount") || "",
    openingBalanceNote: formData.get("openingBalanceNote") || "",
  });
  if (!parsed.success) {
    return {
      error: "Please check the form.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const data = parsed.data;
  const nameNormalized = normalizeName(data.name);

  const orFilters: { nameNormalized?: string; phone?: string }[] = [
    { nameNormalized },
  ];
  if (data.phone) orFilters.push({ phone: data.phone });

  const candidates = await prisma.member.findMany({
    where: { deletedAt: null, OR: orFilters },
    select: { id: true, name: true, phone: true, memberNo: true },
    take: 8,
  });

  const matches = candidates.filter((d) => {
    if (data.phone && d.phone && d.phone === data.phone) return true;
    return normalizeName(d.name) === nameNormalized;
  });

  if (matches.length > 0 && data.confirmDuplicate !== "yes") {
    return {
      error: "Similar member(s) already exist. Confirm to save anyway.",
      duplicates: matches,
    };
  }

  let customPaise: bigint | null = null;
  if (data.taxCategory === "CUSTOM") {
    try {
      customPaise = rupeesToPaise(data.taxCustomAmount || "0");
    } catch {
      return { error: "Enter a valid custom tax amount" };
    }
    if (customPaise <= 0n) return { error: "Custom amount must be greater than zero" };
  }
  if (data.taxCategory === "EXEMPT" && !(data.exemptReason ?? "").trim()) {
    return { error: "Enter a reason for exemption" };
  }

  let openingPaise: bigint | null = null;
  const openingRaw = (data.openingBalanceAmount ?? "").trim();
  if (openingRaw) {
    try {
      openingPaise = rupeesToPaise(openingRaw);
    } catch {
      return { error: "Enter a valid opening balance amount" };
    }
    if (openingPaise < 0n) {
      return { error: "Opening balance cannot be negative" };
    }
    if (openingPaise === 0n) openingPaise = null;
  }

  const maxNo = await prisma.member.aggregate({ _max: { memberNo: true } });
  const member = await prisma.member.create({
    data: {
      memberNo: (maxNo._max.memberNo ?? 0) + 1,
      name: data.name.trim(),
      nameNormalized,
      phone: data.phone?.trim() || null,
      address: data.address?.trim() || null,
      remark: data.remark?.trim() || null,
      taxCategory: data.taxCategory,
      taxCustomPaise: customPaise,
      exemptReason:
        data.taxCategory === "EXEMPT"
          ? (data.exemptReason ?? "").trim()
          : null,
    },
  });

  await ensureMemberTaxDue({
    memberId: member.id,
    taxCategory: data.taxCategory,
    taxCustomPaise: customPaise,
    exemptReason: data.exemptReason,
    createdById: user.id,
  });

  if (openingPaise && openingPaise > 0n) {
    await upsertOpeningBalanceDue({
      memberId: member.id,
      amountPaise: openingPaise,
      note: data.openingBalanceNote?.trim() || "Opening balance",
      createdById: user.id,
    });
  }

  await writeAuditLog({
    userId: null,
    action: "CREATE",
    entityType: "member",
    entityId: member.id,
    summary: `Added member ${member.name} (${data.taxCategory}) · by ${user.fullName}`,
    details: { actorId: user.id },
  }).catch(() => undefined);

  revalidatePath("/members");
  revalidatePath("/pending");
  revalidatePath("/");
  revalidatePath("/tax");

  redirect(`/members/${member.id}`);
}

export async function softDeleteMemberAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") || "");
  const reason = String(formData.get("reason") || "").trim() || "Deactivated from members list";
  if (!id) return;

  const payments = await prisma.moneyPayment.count({ where: { memberId: id } });
  const taxPayments = await prisma.taxPayment.count({ where: { memberId: id } });
  // Soft-deactivate only — never hard delete
  await prisma.member.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      status: "INACTIVE",
      deactivatedAt: new Date(),
      deactivatedById: user.id,
      deactivateReason: reason,
      deactivateDuesPolicy: "KEEP_PENDING",
    },
  });
  await writeAuditLog({
    userId: null,
    action: "DEACTIVATE",
    entityType: "member",
    entityId: id,
    summary: `Deactivated member (${payments + taxPayments} payment records kept)`,
    details: { reason, actorId: user.id },
  }).catch(() => undefined);
  revalidatePath("/members");
  revalidatePath("/");
  revalidatePath("/pending");
}

export async function ensureDueForMemberAction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") || "");
  const category = String(formData.get("taxCategory") || "STANDARD") as
    | "STANDARD"
    | "HALF"
    | "CUSTOM"
    | "EXEMPT";
  if (!id) return;

  let customPaise: bigint | null = null;
  const customRaw = String(formData.get("taxCustomAmount") || "");
  if (category === "CUSTOM" && customRaw) {
    customPaise = rupeesToPaise(customRaw);
  }

  await prisma.member.update({
    where: { id },
    data: {
      taxCategory: category,
      taxCustomPaise: customPaise,
      exemptReason:
        category === "EXEMPT"
          ? String(formData.get("exemptReason") || "Exempt")
          : null,
    },
  });

  await ensureMemberTaxDue({
    memberId: id,
    taxCategory: category,
    taxCustomPaise: customPaise,
    exemptReason: String(formData.get("exemptReason") || ""),
    createdById: user.id,
  });

  revalidatePath(`/members/${id}`);
  revalidatePath("/pending");
  revalidatePath("/tax");
  revalidatePath("/");
}

const openingBalanceSchema = z.object({
  memberId: z.string().min(1),
  amount: z.string().trim().min(1, "Enter opening balance (0 to clear)"),
  note: z.string().trim().max(200).optional().or(z.literal("")),
});

export type OpeningBalanceFormState = { error?: string; success?: string };

export async function setOpeningBalanceAction(
  _prev: OpeningBalanceFormState,
  formData: FormData
): Promise<OpeningBalanceFormState> {
  const user = await requireUser();
  const parsed = openingBalanceSchema.safeParse({
    memberId: formData.get("memberId"),
    amount: formData.get("amount"),
    note: formData.get("note") || "",
  });
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors.amount?.[0] ?? "Check the form" };
  }

  let amountPaise: bigint;
  try {
    amountPaise = rupeesToPaise(parsed.data.amount);
  } catch {
    return { error: "Enter a valid amount in rupees" };
  }

  try {
    await upsertOpeningBalanceDue({
      memberId: parsed.data.memberId,
      amountPaise,
      note: parsed.data.note?.trim() || "Opening balance",
      createdById: user.id,
    });
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Could not save opening balance",
    };
  }

  await writeAuditLog({
    userId: null,
    action: "UPDATE",
    entityType: "member",
    entityId: parsed.data.memberId,
    summary: `Opening balance set · by ${user.fullName}`,
    details: { amountPaise: amountPaise.toString(), actorId: user.id },
  }).catch(() => undefined);

  revalidatePath(`/members/${parsed.data.memberId}`);
  revalidatePath("/members");
  revalidatePath("/pending");
  revalidatePath("/tax");
  revalidatePath("/");

  return { success: "Opening balance saved" };
}

export type MarkDeceasedFormState = {
  error?: string;
  success?: string;
};

export async function markMemberDeceasedAction(
  _prev: MarkDeceasedFormState,
  formData: FormData
): Promise<MarkDeceasedFormState> {
  const user = await requirePermission("members:write");
  const memberId = String(formData.get("memberId") || "");
  const confirm = formData.get("confirm") === "yes";
  const note = String(formData.get("note") || "").trim();

  if (!memberId) return { error: "Member not found." };
  if (!confirm) {
    return { error: "Please confirm that you intend to record this with care." };
  }

  const member = await prisma.member.findFirst({
    where: { id: memberId, deletedAt: null },
  });
  if (!member) return { error: "Member not found." };
  if (member.status === "DECEASED") {
    return { error: "This member is already recorded as deceased." };
  }

  const { settings, campaign } = await ensureFinanceBootstrap();
  const amountPaise = settings.deathContributionPaise;

  await prisma.$transaction(async (tx) => {
    await tx.member.update({
      where: { id: memberId },
      data: {
        status: "DECEASED",
        deactivatedAt: new Date(),
        deactivatedById: user.id,
        deactivateReason: note || "Recorded as deceased",
      },
    });

    if (note) {
      await tx.memberNote.create({
        data: {
          memberId,
          body: note,
          createdBy: user.id,
        },
      });
    }
  });

  let charged = 0;
  try {
    const result = await applyDeathFundContributions({
      deceasedMemberId: memberId,
      deceasedName: member.name,
      amountPaise,
      campaignId: campaign.id,
      createdById: user.id,
    });
    charged = result.membersCharged;
  } catch (e) {
    await prisma.member.update({
      where: { id: memberId },
      data: {
        status: member.status,
        deactivatedAt: member.deactivatedAt,
        deactivatedById: member.deactivatedById,
        deactivateReason: member.deactivateReason,
      },
    });
    return {
      error:
        e instanceof Error ? e.message : "Could not apply death fund entries.",
    };
  }

  await writeAuditLog({
    userId: null,
    action: "UPDATE",
    entityType: "member",
    entityId: memberId,
    summary: `Recorded ${member.name} as deceased · death fund ${formatPaiseINR(amountPaise, { decimals: 0 })} × ${charged} members · by ${user.fullName}`,
    details: {
      actorId: user.id,
      deathContributionPaise: amountPaise.toString(),
      membersCharged: charged,
    },
  }).catch(() => undefined);

  revalidatePath(`/members/${memberId}`);
  revalidatePath("/members");
  revalidatePath("/tax");
  revalidatePath("/pending");
  revalidatePath("/reports");
  revalidatePath("/");

  return {
    success:
      charged > 0
        ? `Recorded with respect. ${charged} active members have ${formatPaiseINR(amountPaise, { decimals: 0 })} added to collect.`
        : "Recorded with respect. No active members to assess.",
  };
}
