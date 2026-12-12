"use client";

import Link from "next/link";
import { useMemo } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/members/status-badge";
import { useAppData } from "@/components/app-data/use-app-data";
import { buttonVariants } from "@/components/ui/button";
import { initials } from "@/lib/auth-shared";
import { formatPaiseINR } from "@/lib/money-paise";
import { DataTableShell } from "@/components/shared/data-table-shell";
import { cn } from "@/lib/utils";

export function PendingClient() {
  const data = useAppData();
  const rows = useMemo(
    () =>
      data.tax.rows.filter((r) => BigInt(r.outstandingPaise) > 0n),
    [data.tax.rows]
  );

  const totalOutstanding = useMemo(
    () => rows.reduce((s, r) => s + BigInt(r.outstandingPaise), 0n),
    [rows]
  );

  if (rows.length === 0) {
    return (
      <div>
        <PageHeader
          title="Pending"
          description={`${data.dashboard.campaignName} · collection queue`}
        />
        <EmptyState
          title="Nothing left to collect"
          description="Everyone with a tax due for this year has paid — or dues have not been generated yet."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link
                href="/tax"
                className={cn(
                  buttonVariants({ variant: "yellow", size: "pill" }),
                  "min-h-11"
                )}
              >
                Open tax board
              </Link>
              <Link
                href="/members#add"
                className={cn(
                  buttonVariants({ variant: "outline", size: "pill" }),
                  "min-h-11"
                )}
              >
                Add member
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Pending"
        description={`${rows.length} to collect · ${formatPaiseINR(totalOutstanding.toString(), { decimals: 0 })} outstanding · ${data.dashboard.campaignName}`}
        actions={
          <Link
            href="/tax?status=OPEN"
            className={cn(
              buttonVariants({ variant: "outline", size: "pill" }),
              "min-h-11"
            )}
          >
            Full tax board
          </Link>
        }
      />

      <ul className="space-y-3 md:hidden">
        {rows.map((r) => (
          <li key={r.dueId} className="bento p-4">
            <div className="flex items-start gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-full bg-maroon text-[11px] font-semibold text-white">
                {initials(r.name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/members/${r.memberId}`}
                      className="font-semibold hover:underline"
                    >
                      {r.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {r.displayId}
                      {r.phone ? ` · ${r.phone}` : ""}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-2 text-sm">
                  <span className="font-semibold tabular-nums">
                    {formatPaiseINR(r.outstandingPaise, { decimals: 0 })}
                  </span>{" "}
                  <span className="text-muted-foreground">left</span>
                </p>
                <Link
                  href={`/members/${r.memberId}?tab=pay`}
                  className={cn(
                    buttonVariants({ variant: "yellow", size: "pill" }),
                    "mt-3 flex min-h-11 w-full items-center justify-center"
                  )}
                >
                  Collect
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <DataTableShell className="hidden md:block">
        <table className="data-table min-w-[720px]">
          <colgroup>
            <col className="dt-member" />
            <col className="dt-money" />
            <col className="dt-money" />
            <col className="dt-money" />
            <col className="dt-status" />
            <col className="dt-action" />
          </colgroup>
          <thead>
            <tr>
              <th>Member</th>
              <th className="text-right">Due</th>
              <th className="text-right">Collected</th>
              <th className="text-right">Outstanding</th>
              <th>Status</th>
              <th className="text-right">
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.dueId}>
                <td>
                  <Link
                    href={`/members/${r.memberId}`}
                    className="font-medium hover:underline"
                  >
                    {r.displayId} · {r.name}
                  </Link>
                </td>
                <td className="text-right tabular-nums">
                  {formatPaiseINR(r.amountPaise, { decimals: 0 })}
                </td>
                <td className="text-right tabular-nums text-brand-green">
                  {formatPaiseINR(r.collectedPaise, { decimals: 0 })}
                </td>
                <td className="text-right font-semibold tabular-nums">
                  {formatPaiseINR(r.outstandingPaise, { decimals: 0 })}
                </td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                <td className="text-right">
                  <Link
                    href={`/members/${r.memberId}?tab=pay`}
                    className={cn(
                      buttonVariants({ variant: "yellow", size: "sm" }),
                      "min-h-10 rounded-full px-4"
                    )}
                  >
                    Collect
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTableShell>
    </div>
  );
}