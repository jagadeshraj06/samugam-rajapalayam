import Decimal from "decimal.js";
import type { MoneyInput } from "@/lib/money";
import { toDecimal } from "@/lib/money";

export type RentRatePoint = {
  monthlyRent: MoneyInput;
  effectiveFrom: Date;
};

/** Rate in force on a calendar date (latest effectiveFrom ≤ date). */
export function rentRateOnDate(
  rates: RentRatePoint[],
  date: Date
): InstanceType<typeof Decimal> | null {
  const sorted = [...rates].sort(
    (a, b) => a.effectiveFrom.getTime() - b.effectiveFrom.getTime()
  );
  let current: RentRatePoint | null = null;
  for (const r of sorted) {
    if (r.effectiveFrom.getTime() <= date.getTime()) current = r;
  }
  return current ? toDecimal(current.monthlyRent) : null;
}

/** First day of the month before `paidOn` (rent often paid the following month). */
export function defaultRentMonthFromPaidOn(paidOn: Date): Date {
  return new Date(paidOn.getFullYear(), paidOn.getMonth() - 1, 1);
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function monthsBetweenInclusive(from: Date, to: Date): Date[] {
  const start = startOfMonth(from);
  const end = startOfMonth(to);
  const out: Date[] = [];
  const cursor = new Date(start);
  while (cursor.getTime() <= end.getTime()) {
    out.push(new Date(cursor));
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return out;
}

export function outstandingForLease(input: {
  leaseStart: Date;
  asOf: Date;
  rates: RentRatePoint[];
  payments: { rentMonth: Date; amount: MoneyInput }[];
}): {
  due: InstanceType<typeof Decimal>;
  paid: InstanceType<typeof Decimal>;
  outstanding: InstanceType<typeof Decimal>;
} {
  const months = monthsBetweenInclusive(input.leaseStart, input.asOf);
  let due = new Decimal(0);
  for (const month of months) {
    const rate = rentRateOnDate(input.rates, month);
    if (rate) due = due.plus(rate);
  }

  let paid = new Decimal(0);
  for (const p of input.payments) {
    paid = paid.plus(toDecimal(p.amount));
  }

  const outstanding = Decimal.max(due.minus(paid), 0);
  return { due, paid, outstanding };
}
