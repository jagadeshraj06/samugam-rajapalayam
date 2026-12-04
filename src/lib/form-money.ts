import { paiseToRupeeDecimal, rupeesToPaise, type Paise } from "@/lib/money-paise";

/** Parse a form money field into Decimal string + paise. */
export function parseFormMoney(value: string | number): {
  rupees: string;
  paise: Paise;
} {
  const cleaned = String(value).replace(/[₹,\s]/g, "").trim();
  const paise = rupeesToPaise(cleaned || "0");
  return {
    rupees: paiseToRupeeDecimal(paise).toFixed(2),
    paise,
  };
}
