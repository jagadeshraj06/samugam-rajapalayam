"use server";

import { revalidatePath } from "next/cache";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { parseFormMoney } from "@/lib/form-money";
import { prisma } from "@/lib/prisma";
import { createLoanSchema } from "@/lib/validations/loans";
import { z } from "zod";

export type LoanFormState = {
  error?: string;
  success?: string;
};

export async function createLoanAction(
  _prev: LoanFormState,
  formData: FormData
): Promise<LoanFormState> {
  const user = await requirePermission("loans:write");
  const parsed = createLoanSchema
    .omit({ principal: true })
    .extend({
      principal: z.string().optional(),
    })
    .safeParse({
      borrowerName: formData.get("borrowerName"),
      borrowerId: formData.get("borrowerId") || "",
      principal: formData.get("principal") || "0",
      startDate: formData.get("startDate"),
      remark: formData.get("remark") || "",
    });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  const startDate = new Date(parsed.data.startDate);
  if (Number.isNaN(startDate.getTime())) {
    return { error: "Enter a valid start date." };
  }

  let money;
  try {
    money = parseFormMoney(String(formData.get("principal") || "0"));
  } catch {
    return { error: "Enter a valid principal amount." };
  }
  let interestMoney = { paise: 0n, rupees: "0" };
  const interestRaw = String(formData.get("interestAccrued") || "").trim();
  if (interestRaw) {
    try {
      interestMoney = parseFormMoney(interestRaw);
    } catch {
      return { error: "Enter a valid interest amount." };
    }
  }
  if (money.paise <= 0n && interestMoney.paise <= 0n) {
    return { error: "Enter principal and/or accrued interest." };
  }

  const borrowerId = parsed.data.borrowerId?.trim() || null;
  if (borrowerId) {
    const member = await prisma.member.findFirst({
      where: { id: borrowerId, deletedAt: null },
    });
    if (!member) return { error: "Member not found." };
  }

  const loan = await prisma.loan.create({
    data: {
      borrowerName: parsed.data.borrowerName,
      borrowerId,
      principal: money.rupees,
      principalPaise: money.paise,
      interestAccrued: interestMoney.rupees,
      interestAccruedPaise: interestMoney.paise,
      startDate,
      remark: parsed.data.remark?.trim() || null,
    },
  });

  await writeAuditLog({
    userId: null,
    action: "CREATE",
    entityType: "Loan",
    entityId: loan.id,
    summary: `Loan to ${loan.borrowerName} · ₹${money.rupees} · by ${user.fullName}`,
    details: { actorId: user.id },
  }).catch(() => undefined);

  revalidatePath("/loans");
  return { success: `Loan recorded for ${loan.borrowerName}.` };
}

export async function postLoanInterestAction(
  _prev: LoanFormState,
  formData: FormData
): Promise<LoanFormState> {
  const user = await requirePermission("loans:write");
  const loanId = String(formData.get("loanId") || "");
  if (!loanId) return { error: "Missing loan" };

  const settings = await prisma.settings.findFirst();
  const rate = Number(settings?.interestRateMonthly ?? 0.025);
  const months = settings?.interestPostMonths ?? 3;

  const loan = await prisma.loan.findUnique({ where: { id: loanId } });
  if (!loan || loan.isClosed) return { error: "Loan not found" };

  const principal = Number(loan.principal);
  const oldInterest = Number(loan.interestAccrued);
  const posted = principal * rate * months;
  const newInterest = oldInterest + posted;

  await prisma.$transaction([
    prisma.interestPosting.create({
      data: {
        loanId: loan.id,
        postedOn: new Date(),
        amount: posted,
        amountPaise: BigInt(Math.round(posted * 100)),
        rateUsed: rate,
        months,
        note: `Quarter posting · ${user.fullName}`,
      },
    }),
    prisma.loan.update({
      where: { id: loan.id },
      data: {
        interestAccrued: newInterest,
        interestAccruedPaise: BigInt(Math.round(newInterest * 100)),
        lastInterestAt: new Date(),
      },
    }),
  ]);

  await writeAuditLog({
    userId: null,
    action: "CREATE",
    entityType: "InterestPosting",
    entityId: loan.id,
    summary: `Interest posted ₹${Math.round(posted)} · ${loan.borrowerName}`,
    details: { actorId: user.id },
  }).catch(() => undefined);

  revalidatePath("/loans");
  return { success: `Interest ₹${Math.round(posted)} posted for ${loan.borrowerName}` };
}

export async function recordLoanRepaymentAction(
  _prev: LoanFormState,
  formData: FormData
): Promise<LoanFormState> {
  const user = await requirePermission("loans:write");
  const loanId = String(formData.get("loanId") || "");
  const target = String(formData.get("target") || "INTEREST");
  if (!loanId) return { error: "Missing loan" };

  let money;
  try {
    money = parseFormMoney(String(formData.get("amount") || ""));
  } catch {
    return { error: "Enter a valid amount" };
  }
  if (money.paise <= 0n) return { error: "Amount must be greater than zero" };

  const paidOn = new Date(String(formData.get("paidOn") || ""));
  if (Number.isNaN(paidOn.getTime())) return { error: "Invalid date" };

  const loan = await prisma.loan.findUnique({ where: { id: loanId } });
  if (!loan || loan.isClosed) return { error: "Loan not found" };

  const amt = Number(money.rupees);
  let principal = Number(loan.principal);
  let interest = Number(loan.interestAccrued);

  if (target === "PRINCIPAL") {
    if (amt > principal) return { error: "Amount exceeds principal" };
    principal -= amt;
  } else {
    if (amt > interest) return { error: "Amount exceeds interest accrued" };
    interest -= amt;
  }

  await prisma.$transaction([
    prisma.loanRepayment.create({
      data: {
        loanId,
        paidOn,
        amount: money.rupees,
        amountPaise: money.paise,
        target: target === "PRINCIPAL" ? "PRINCIPAL" : "INTEREST",
        remark: String(formData.get("remark") || "").trim() || null,
      },
    }),
    prisma.loan.update({
      where: { id: loanId },
      data: {
        principal,
        principalPaise: BigInt(Math.round(principal * 100)),
        interestAccrued: interest,
        interestAccruedPaise: BigInt(Math.round(interest * 100)),
        isClosed: principal <= 0 && interest <= 0,
      },
    }),
  ]);

  revalidatePath("/loans");
  return { success: "Repayment recorded" };
}
