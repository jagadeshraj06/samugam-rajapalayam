import Decimal from "decimal.js";

export type MoneyInput = string | number | InstanceType<typeof Decimal>;

export function toDecimal(value: MoneyInput): InstanceType<typeof Decimal> {
  return value instanceof Decimal ? value : new Decimal(value);
}

/** Format as Indian Rupees, e.g. ₹1,06,800 */
export function formatINR(
  value: MoneyInput,
  options?: { decimals?: number }
): string {
  const d = toDecimal(value);
  const decimals = options?.decimals ?? 0;
  const n = Number(d.toFixed(decimals));
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

export function formatINRCompact(value: MoneyInput): string {
  return formatINR(value, { decimals: 0 });
}

/** Store money as Decimal; prefer whole rupees when possible */
export function parseMoneyInput(raw: string): InstanceType<typeof Decimal> {
  const cleaned = raw.replace(/[₹,\s]/g, "").trim();
  if (!cleaned) {
    throw new Error("Enter an amount");
  }
  const d = new Decimal(cleaned);
  if (!d.isFinite() || d.isNegative()) {
    throw new Error("Amount must be zero or more");
  }
  return d;
}

const DEFAULT_DEATH_FUND_RUPEES = 20;

/** Whole rupees for UI when settings may be missing from cache (avoids NaN). */
export function deathFundRupeesDisplay(value: number | undefined | null): number {
  if (value == null || !Number.isFinite(value) || value < 0) {
    return DEFAULT_DEATH_FUND_RUPEES;
  }
  return value;
}
