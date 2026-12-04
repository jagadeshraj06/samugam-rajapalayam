"use server";

import { revalidatePath } from "next/cache";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { parseFormMoney } from "@/lib/form-money";
import { prisma } from "@/lib/prisma";
import {
  collectRentSchema,
  createPropertySchema,
} from "@/lib/validations/properties";

export type PropertyFormState = {
  error?: string;
  success?: string;
};

function parseDate(value: string): Date | null {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Normalize to 1st of month for rentMonth (accepts YYYY-MM or full date). */
function monthStart(value: string): Date | null {
  const m = value.trim().match(/^(\d{4})-(\d{2})/);
  if (m) {
    return new Date(Number(m[1]), Number(m[2]) - 1, 1);
  }
  const d = parseDate(value);
  if (!d) return null;
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export async function createPropertyAction(
  _prev: PropertyFormState,
  formData: FormData
): Promise<PropertyFormState> {
  const user = await requirePermission("rent:write");
  const parsed = createPropertySchema.safeParse({
    name: formData.get("name"),
    type: formData.get("type") || "HOUSE",
    address: formData.get("address") || "",
    tenantName: formData.get("tenantName"),
    startDate: formData.get("startDate"),
    monthlyRent: formData.get("monthlyRent"),
    note: formData.get("note") || "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  const startDate = parseDate(parsed.data.startDate);
  if (!startDate) return { error: "Enter a valid lease start date." };

  let rent;
  try {
    rent = parseFormMoney(parsed.data.monthlyRent);
  } catch {
    return { error: "Enter a valid monthly rent." };
  }
  if (rent.paise <= 0n) return { error: "Monthly rent must be greater than zero." };

  const property = await prisma.$transaction(async (tx) => {
    const p = await tx.property.create({
      data: {
        name: parsed.data.name,
        type: parsed.data.type,
        address: parsed.data.address?.trim() || null,
      },
    });
    const lease = await tx.lease.create({
      data: {
        propertyId: p.id,
        tenantName: parsed.data.tenantName,
        startDate,
      },
    });
    await tx.rentRate.create({
      data: {
        leaseId: lease.id,
        monthlyRent: rent.rupees,
        monthlyRentPaise: rent.paise,
        effectiveFrom: startDate,
        note: parsed.data.note?.trim() || null,
      },
    });
    return p;
  });

  await writeAuditLog({
    userId: null,
    action: "CREATE",
    entityType: "Property",
    entityId: property.id,
    summary: `Added property ${property.name} · tenant ${parsed.data.tenantName} · by ${user.fullName}`,
    details: { actorId: user.id },
  }).catch(() => undefined);

  revalidatePath("/properties");
  return { success: `Added “${property.name}”.` };
}

export async function collectRentAction(
  _prev: PropertyFormState,
  formData: FormData
): Promise<PropertyFormState> {
  const user = await requirePermission("rent:write");
  const parsed = collectRentSchema.safeParse({
    leaseId: formData.get("leaseId"),
    amount: formData.get("amount"),
    rentMonth: formData.get("rentMonth"),
    paidOn: formData.get("paidOn"),
    mode: formData.get("mode") || "CASH",
    remark: formData.get("remark") || "",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  const rentMonth = monthStart(parsed.data.rentMonth);
  const paidOn = parseDate(parsed.data.paidOn);
  if (!rentMonth) return { error: "Enter a valid rent month." };
  if (!paidOn) return { error: "Enter a valid payment date." };

  let money;
  try {
    money = parseFormMoney(parsed.data.amount);
  } catch {
    return { error: "Enter a valid amount." };
  }
  if (money.paise <= 0n) return { error: "Amount must be greater than zero." };

  const lease = await prisma.lease.findUnique({
    where: { id: parsed.data.leaseId },
    include: { property: true },
  });
  if (!lease || !lease.isActive) return { error: "Lease not found." };

  const payment = await prisma.rentPayment.create({
    data: {
      leaseId: lease.id,
      amount: money.rupees,
      amountPaise: money.paise,
      rentMonth,
      paidOn,
      mode: parsed.data.mode,
      remark: parsed.data.remark?.trim() || null,
    },
  });

  await writeAuditLog({
    userId: null,
    action: "CREATE",
    entityType: "RentPayment",
    entityId: payment.id,
    summary: `Rent collected · ${lease.property.name} · ₹${money.rupees} · by ${user.fullName}`,
    details: { actorId: user.id },
  }).catch(() => undefined);

  revalidatePath("/properties");
  return { success: "Rent recorded." };
}
