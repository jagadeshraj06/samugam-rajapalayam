import "server-only";

import { prisma } from "@/lib/prisma";

export async function listLoans() {
  const settings = await prisma.settings.findFirst();
  const rate = Number(settings?.interestRateMonthly ?? 0.025);
  const months = settings?.interestPostMonths ?? 3;

  const loans = await prisma.loan.findMany({
    where: { isClosed: false },
    orderBy: { borrowerName: "asc" },
  });

  const rows = loans.map((l) => {
    const principal = Number(l.principal);
    const interest = Number(l.interestAccrued);
    const nextQuarter = interest + principal * rate * months;
    return {
      ...l,
      principal,
      interest,
      nextQuarter,
    };
  });

  return {
    rows,
    rate,
    months,
    totals: {
      principal: rows.reduce((s, r) => s + r.principal, 0),
      interest: rows.reduce((s, r) => s + r.interest, 0),
      nextQuarter: rows.reduce((s, r) => s + r.nextQuarter, 0),
    },
  };
}
