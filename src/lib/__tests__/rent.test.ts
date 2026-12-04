import { describe, expect, it } from "vitest";
import {
  defaultRentMonthFromPaidOn,
  outstandingForLease,
  rentRateOnDate,
} from "@/lib/rent";

describe("rent revision", () => {
  const rates = [
    { monthlyRent: 1800, effectiveFrom: new Date(2026, 1, 1) },
    { monthlyRent: 2150, effectiveFrom: new Date(2026, 10, 1) },
  ];

  it("uses new rate from effective date", () => {
    expect(
      rentRateOnDate(rates, new Date(2026, 3, 1))?.toNumber()
    ).toBe(1800);
    expect(
      rentRateOnDate(rates, new Date(2026, 10, 15))?.toNumber()
    ).toBe(2150);
  });

  it("defaults rent month to previous calendar month", () => {
    const paidOn = new Date(2026, 10, 13); // 13 Nov 2026
    const rentMonth = defaultRentMonthFromPaidOn(paidOn);
    expect(rentMonth.getFullYear()).toBe(2026);
    expect(rentMonth.getMonth()).toBe(9); // Oct
    expect(rentMonth.getDate()).toBe(1);
  });

  it("computes outstanding after payments", () => {
    const calc = outstandingForLease({
      leaseStart: new Date(2026, 1, 1),
      asOf: new Date(2026, 3, 1),
      rates: [{ monthlyRent: 3600, effectiveFrom: new Date(2026, 1, 1) }],
      payments: [
        { rentMonth: new Date(2026, 1, 1), amount: 3600 },
        { rentMonth: new Date(2026, 2, 1), amount: 3600 },
      ],
    });
    // Feb, Mar, Apr due = 10800; paid 7200; outstanding 3600
    expect(calc.due.toNumber()).toBe(10800);
    expect(calc.paid.toNumber()).toBe(7200);
    expect(calc.outstanding.toNumber()).toBe(3600);
  });
});
