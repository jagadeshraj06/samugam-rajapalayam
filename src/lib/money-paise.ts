import Decimal from "decimal.js";

/** Integer paise — finance SoT. 1 INR = 100 paise. Never use IEEE float for money. */

export type Paise = bigint;
type DecimalInstance = InstanceType<typeof Decimal>;

export function rupeesToPaise(rupees: string | number | DecimalInstance): Paise {
  const d = rupees instanceof Decimal ? rupees : new Decimal(rupees);
  if (!d.isFinite()) throw new Error("Invalid money amount");
  // Exact to 2 decimal places; reject hidden fractions of a paisa
  const scaled = d.times(100);
  if (!scaled.isInteger()) {
    throw new Error("Amount must be a whole number of paise (max 2 decimal places)");
  }
  return BigInt(scaled.toFixed(0));
}

export function paiseToRupeeDecimal(
  paise: Paise | number | string
): DecimalInstance {
  return new Decimal(paise.toString()).dividedBy(100);
}

export function formatPaiseINR(
  paise: Paise | number | string,
  options?: { decimals?: number }
): string {
  const decimals = options?.decimals ?? 2;
  const rupees = paiseToRupeeDecimal(BigInt(paise.toString()));
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Number(rupees.toFixed(decimals)));
}

export function assertPositivePaise(paise: Paise): void {
  if (paise <= 0n) throw new Error("Amount must be greater than zero");
}

export function duePendingPaise(input: {
  amountPaise: Paise;
  waivedPaise: Paise;
  allocatedPaise: Paise;
}): Paise {
  const pending = input.amountPaise - input.waivedPaise - input.allocatedPaise;
  return pending > 0n ? pending : 0n;
}
