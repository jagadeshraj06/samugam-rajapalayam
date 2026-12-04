/** Human-readable labels — never show raw DB enums in UI. */

export function taxCategoryLabel(
  category: string | null | undefined
): string {
  switch (category) {
    case "STANDARD":
      return "Standard";
    case "HALF":
      return "Half";
    case "CUSTOM":
      return "Custom";
    case "EXEMPT":
      return "Exempt";
    default:
      return category?.trim() || "—";
  }
}

export function memberStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case "ACTIVE":
      return "Active";
    case "INACTIVE":
      return "Inactive";
    case "DECEASED":
      return "Deceased";
    default:
      return status?.trim() || "—";
  }
}

export function dueKindLabel(
  kind: string | null | undefined,
  taxYear?: string | null
): string {
  if (taxYear?.startsWith("DEATH/") && kind === "ADJUSTMENT") {
    return "மரண நிதம் · Death fund";
  }
  if (taxYear === "OPENING" && kind === "ARREARS") return "Opening balance";
  switch (kind) {
    case "TAX":
      return taxYear ? `Tax · ${taxYear}` : "Tax";
    case "ARREARS":
      return taxYear ? `Arrears · ${taxYear}` : "Arrears";
    case "ADJUSTMENT":
      return "Adjustment";
    case "OTHER":
      return "Other";
    default:
      return kind?.trim() || "Due";
  }
}

export function paymentModeLabel(mode: string | null | undefined): string {
  switch (mode) {
    case "CASH":
      return "Cash";
    case "UPI":
      return "UPI";
    case "BANK":
    case "BANK_TRANSFER":
      return "Bank";
    case "CHEQUE":
      return "Cheque";
    default:
      return mode?.trim() || "—";
  }
}
