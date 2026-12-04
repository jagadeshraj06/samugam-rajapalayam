"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { parseFormMoney } from "@/lib/form-money";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  partyName: z.string().trim().min(1, "Enter a name or description").max(200),
  entryDate: z.string().optional(),
  direction: z.enum(["INCOME", "EXPENSE"]),
  amount: z.string().min(1, "Enter amount"),
  categoryName: z.string().trim().max(80).optional(),
  account: z.enum(["CASH_BOOK", "BANK"]).default("CASH_BOOK"),
  remark: z.string().trim().max(300).optional(),
});

export type LedgerFormState = { error?: string; success?: string };

export async function createLedgerEntryAction(
  _prev: LedgerFormState,
  formData: FormData
): Promise<LedgerFormState> {
  const user = await requirePermission("ledger:write");
  const parsed = schema.safeParse({
    partyName: formData.get("partyName"),
    entryDate: formData.get("entryDate") || "",
    direction: formData.get("direction") || "INCOME",
    amount: formData.get("amount"),
    categoryName: formData.get("categoryName") || "",
    account: formData.get("account") || "CASH_BOOK",
    remark: formData.get("remark") || "",
  });
  if (!parsed.success) {
    return {
      error: parsed.error.flatten().fieldErrors.amount?.[0] ?? "Check the form",
    };
  }

  let money;
  try {
    money = parseFormMoney(parsed.data.amount);
  } catch {
    return { error: "Enter a valid amount" };
  }
  if (money.paise <= 0n) return { error: "Amount must be greater than zero" };

  let entryDate: Date | null = null;
  let hasNoDate = true;
  if (parsed.data.entryDate?.trim()) {
    entryDate = new Date(parsed.data.entryDate);
    if (Number.isNaN(entryDate.getTime())) return { error: "Invalid date" };
    hasNoDate = false;
  }

  let categoryId: string | null = null;
  const catName = parsed.data.categoryName?.trim();
  if (catName) {
    const existing = await prisma.ledgerCategory.findUnique({
      where: { name: catName },
    });
    if (existing) categoryId = existing.id;
    else {
      const created = await prisma.ledgerCategory.create({
        data: { name: catName },
      });
      categoryId = created.id;
    }
  }

  const income = parsed.data.direction === "INCOME" ? money.rupees : "0";
  const expense = parsed.data.direction === "EXPENSE" ? money.rupees : "0";

  await prisma.ledgerEntry.create({
    data: {
      partyName: parsed.data.partyName,
      entryDate,
      hasNoDate,
      account: parsed.data.account,
      categoryId,
      remark: parsed.data.remark?.trim() || null,
      income,
      expense,
      amountPaise: money.paise,
      direction: parsed.data.direction === "INCOME" ? "IN" : "OUT",
      sourceType: parsed.data.direction === "INCOME" ? "DONATION" : "EXPENSE",
      createdById: user.id,
    },
  });

  await writeAuditLog({
    userId: null,
    action: "CREATE",
    entityType: "ledger_entry",
    summary: `${parsed.data.direction === "INCOME" ? "Income" : "Expense"} ${parsed.data.partyName} · ${user.fullName}`,
    details: { actorId: user.id },
  }).catch(() => undefined);

  revalidatePath("/ledger");
  revalidatePath("/reports");
  revalidatePath("/");
  return { success: "Entry saved" };
}

export async function listLedgerCategoriesAction(): Promise<string[]> {
  await requirePermission("ledger:read");
  const cats = await prisma.ledgerCategory.findMany({
    orderBy: { name: "asc" },
  });
  return cats.map((c) => c.name);
}