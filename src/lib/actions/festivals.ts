"use server";

import { revalidatePath } from "next/cache";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { parseFormMoney } from "@/lib/form-money";
import { financialYearLabel } from "@/lib/fy";
import { prisma } from "@/lib/prisma";
import {
  createFestivalEventSchema,
  festivalLineItemSchema,
} from "@/lib/validations/festivals";

export type FestivalFormState = {
  error?: string;
  success?: string;
};

function parseOptionalDate(value: string | undefined | null): Date | null {
  const t = value?.trim();
  if (!t) return null;
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function createFestivalEventAction(
  _prev: FestivalFormState,
  formData: FormData
): Promise<FestivalFormState> {
  const user = await requirePermission("festival:write");
  const parsed = createFestivalEventSchema.safeParse({
    name: formData.get("name"),
    financialYear: formData.get("financialYear") || "",
    budget: formData.get("budget") || "",
    startsOn: formData.get("startsOn") || "",
    endsOn: formData.get("endsOn") || "",
    note: formData.get("note") || "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  const data = parsed.data;
  let budgetPaise: bigint | null = null;
  let budgetRupees: string | null = null;
  if (data.budget !== undefined && data.budget !== "") {
    try {
      const m = parseFormMoney(data.budget);
      budgetPaise = m.paise;
      budgetRupees = m.rupees;
    } catch {
      return { error: "Enter a valid budget amount." };
    }
  }

  const event = await prisma.festivalEvent.create({
    data: {
      name: data.name,
      financialYear: data.financialYear?.trim() || financialYearLabel(),
      budget: budgetRupees,
      budgetPaise,
      startsOn: parseOptionalDate(data.startsOn),
      endsOn: parseOptionalDate(data.endsOn),
      note: data.note?.trim() || null,
    },
  });

  await writeAuditLog({
    userId: null,
    action: "CREATE",
    entityType: "FestivalEvent",
    entityId: event.id,
    summary: `Created festival account ${event.name} · by ${user.fullName}`,
    details: { actorId: user.id },
  }).catch(() => undefined);

  revalidatePath("/festivals");
  return { success: `Created “${event.name}”. Add line items below.` };
}

export async function addFestivalLineItemAction(
  _prev: FestivalFormState,
  formData: FormData
): Promise<FestivalFormState> {
  const user = await requirePermission("festival:write");
  const parsed = festivalLineItemSchema.safeParse({
    eventId: formData.get("eventId"),
    vendorName: formData.get("vendorName"),
    description: formData.get("description") || "",
    amount: formData.get("amount"),
    isAdvance: formData.get("isAdvance") === "on" || formData.get("isAdvance") === "true",
    linkedItemId: formData.get("linkedItemId") || "",
    entryDate: formData.get("entryDate") || "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  let money;
  try {
    money = parseFormMoney(parsed.data.amount);
  } catch {
    return { error: "Enter a valid amount." };
  }
  if (money.paise <= 0n) return { error: "Amount must be greater than zero." };

  const event = await prisma.festivalEvent.findUnique({
    where: { id: parsed.data.eventId },
  });
  if (!event) return { error: "Festival account not found." };

  const item = await prisma.festivalLineItem.create({
    data: {
      eventId: event.id,
      vendorName: parsed.data.vendorName,
      description: parsed.data.description?.trim() || null,
      amount: money.rupees,
      amountPaise: money.paise,
      isAdvance: parsed.data.isAdvance,
      linkedItemId: parsed.data.linkedItemId?.trim() || null,
      entryDate: parseOptionalDate(parsed.data.entryDate),
    },
  });

  await writeAuditLog({
    userId: null,
    action: "CREATE",
    entityType: "FestivalLineItem",
    entityId: item.id,
    summary: `Festival line · ${item.vendorName} · ₹${money.rupees}${item.isAdvance ? " (advance)" : ""} · by ${user.fullName}`,
    details: { actorId: user.id },
  }).catch(() => undefined);

  revalidatePath("/festivals");
  return { success: "Line item added." };
}
