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

      <section className="bento hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-border/70 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Member</th>
              <th className="px-4 py-3 text-right font-medium">Due</th>
              <th className="px-4 py-3 text-right font-medium">Collected</th>
              <th className="px-4 py-3 text-right font-medium">Outstanding</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.dueId} className="border-b border-border/50">
                <td className="px-4 py-3">
                  <Link
                    href={`/members/${r.memberId}`}
                    className="font-medium hover:underline"
                  >
                    {r.displayId} · {r.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {formatPaiseINR(r.amountPaise, { decimals: 0 })}
                </td>
                <td className="px-4 py-3 text-right tabular-nums text-brand-green">
                  {formatPaiseINR(r.collectedPaise, { decimals: 0 })}
                </td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">
                  {formatPaiseINR(r.outstandingPaise, { decimals: 0 })}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={r.status} />
                </td>
                <td className="px-4 py-3 text-right">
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
      </section>
    </div>
  );
}