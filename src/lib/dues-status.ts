import type { Paise } from "@/lib/money-paise";
import { duePendingPaise } from "@/lib/money-paise";

export type DueStatus =
  | "PAID"
  | "PARTIAL"
  | "PENDING"
  | "OVERDUE"
  | "WAIVED";

export function calcDueStatus(input: {
  amountPaise: Paise;
  waivedPaise: Paise;
  allocatedPaise: Paise;
  dueDate?: Date | null;
  asOf?: Date;
}): { status: DueStatus; outstandingPaise: Paise; collectedPaise: Paise } {
  const collectedPaise = input.allocatedPaise;
  const outstandingPaise = duePendingPaise({
    amountPaise: input.amountPaise,
    waivedPaise: input.waivedPaise,
    allocatedPaise: input.allocatedPaise,
  });

  const netDue = input.amountPaise - input.waivedPaise;
  if (netDue <= 0n && input.waivedPaise > 0n) {
    return { status: "WAIVED", outstandingPaise: 0n, collectedPaise };
  }
  if (outstandingPaise === 0n) {
    return { status: "PAID", outstandingPaise: 0n, collectedPaise };
  }
  if (collectedPaise > 0n) {
    return { status: "PARTIAL", outstandingPaise, collectedPaise };
  }
  const asOf = input.asOf ?? new Date();
  if (input.dueDate && asOf.getTime() > input.dueDate.getTime()) {
    return { status: "OVERDUE", outstandingPaise, collectedPaise };
  }
  return { status: "PENDING", outstandingPaise, collectedPaise };
}

export function statusLabel(status: DueStatus): string {
  switch (status) {
    case "PAID":
      return "Paid";
    case "PARTIAL":
      return "Partial";
    case "PENDING":
      return "Pending";
    case "OVERDUE":
      return "Overdue";
    case "WAIVED":
      return "Waived";
  }
}

export function statusTone(
  status: DueStatus
): "green" | "yellow" | "red" | "muted" {
  switch (status) {
    case "PAID":
      return "green";
    case "PARTIAL":
    case "PENDING":
      return "yellow";
    case "OVERDUE":
      return "red";
    case "WAIVED":
      return "muted";
  }
}

/** Member register status (includes deceased). */
export function memberStatusTone(
  status: string | null | undefined
): "green" | "yellow" | "red" | "muted" {
  switch (status) {
    case "ACTIVE":
      return "green";
    case "DECEASED":
      return "muted";
    case "INACTIVE":
      return "yellow";
    default:
      return "muted";
  }
}
