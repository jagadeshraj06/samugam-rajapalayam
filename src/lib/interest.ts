import Decimal from "decimal.js";
import type { MoneyInput } from "@/lib/money";
import { toDecimal } from "@/lib/money";

/** Simple interest posting every N months: newInterest = old + principal × rate × months */
export function postQuarterlyInterest(input: {
  principal: MoneyInput;
  oldInterest: MoneyInput;
  monthlyRate: MoneyInput;
  months?: number;
}): {
  newInterest: InstanceType<typeof Decimal>;
  posted: InstanceType<typeof Decimal>;
} {
  const principal = toDecimal(input.principal);
  const oldInterest = toDecimal(input.oldInterest);
  const rate = toDecimal(input.monthlyRate);
  const months = input.months ?? 3;
  const posted = principal.times(rate).times(months);
  return {
    posted,
    newInterest: oldInterest.plus(posted),
  };
}

export function interestDueAfterNextQuarter(input: {
  principal: MoneyInput;
  interestAccrued: MoneyInput;
  monthlyRate: MoneyInput;
  months?: number;
}): InstanceType<typeof Decimal> {
  return postQuarterlyInterest({
    principal: input.principal,
    oldInterest: input.interestAccrued,
    monthlyRate: input.monthlyRate,
    months: input.months,
  }).newInterest;
}
