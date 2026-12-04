import "server-only";

import { prisma } from "@/lib/prisma";
import { outstandingForLease, rentRateOnDate } from "@/lib/rent";

export async function listPropertiesWithRent(asOf = new Date()) {
  const properties = await prisma.property.findMany({
    where: { isActive: true },
    include: {
      leases: {
        where: { isActive: true },
        include: {
          rentRates: { orderBy: { effectiveFrom: "asc" } },
          rentPayments: { orderBy: { rentMonth: "asc" } },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return properties.map((p) => {
    const lease = p.leases[0] ?? null;
    if (!lease) {
      return {
        property: p,
        lease: null,
        currentRent: null,
        due: 0,
        paid: 0,
        outstanding: 0,
      };
    }

    const rates = lease.rentRates.map((r) => ({
      monthlyRent: Number(r.monthlyRent),
      effectiveFrom: r.effectiveFrom,
    }));
    const currentRent = rentRateOnDate(rates, asOf);
    const calc = outstandingForLease({
      leaseStart: lease.startDate,
      asOf,
      rates,
      payments: lease.rentPayments.map((rp) => ({
        rentMonth: rp.rentMonth,
        amount: Number(rp.amount),
      })),
    });

    return {
      property: p,
      lease,
      currentRent: currentRent ? Number(currentRent) : null,
      due: Number(calc.due),
      paid: Number(calc.paid),
      outstanding: Number(calc.outstanding),
      rates: lease.rentRates.map((r) => ({
        id: r.id,
        monthlyRent: Number(r.monthlyRent),
        effectiveFrom: r.effectiveFrom,
        note: r.note,
      })),
      recentPayments: lease.rentPayments.slice(-6).map((rp) => ({
        id: rp.id,
        amount: Number(rp.amount),
        paidOn: rp.paidOn,
        rentMonth: rp.rentMonth,
        remark: rp.remark,
      })),
    };
  });
}

export async function getRentTotals(asOf = new Date()) {
  const rows = await listPropertiesWithRent(asOf);
  return {
    count: rows.length,
    due: rows.reduce((s, r) => s + r.due, 0),
    paid: rows.reduce((s, r) => s + r.paid, 0),
    outstanding: rows.reduce((s, r) => s + r.outstanding, 0),
    rows,
  };
}
