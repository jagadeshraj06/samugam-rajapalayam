"use client";

import type { ExportKind } from "@/lib/export/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LABELS: Record<ExportKind, string> = {
  members: "Members & dues",
  "member-register": "Member register",
  tax: "Tax board",
  ledger: "Income book",
  cashbook: "Cashbook",
  receipts: "Receipts",
  loans: "Loans",
  festival: "Festival",
};

export function ExportXlsxButton({
  kind,
  className,
  variant = "outline",
  size = "sm",
  label,
}: {
  kind: ExportKind;
  className?: string;
  variant?: "outline" | "default" | "yellow";
  size?: "sm" | "pill" | "default";
  label?: string;
}) {
  const href = `/api/export/${kind}`;
  return (
    <a
      href={href}
      className={cn(
        buttonVariants({ variant, size }),
        "inline-flex min-h-11 items-center justify-center rounded-full print:hidden",
        className
      )}
    >
      {label ?? LABELS[kind]}
    </a>
  );
}