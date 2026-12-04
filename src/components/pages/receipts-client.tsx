"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useAppData } from "@/components/app-data/use-app-data";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { paymentModeLabel } from "@/lib/labels";
import { formatPaiseINR } from "@/lib/money-paise";
import { formatINRCompact } from "@/lib/money";
import { ExportXlsxButton } from "@/components/shared/export-xlsx-button";
import { cn } from "@/lib/utils";

function formatReceiptDate(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

export function ReceiptsClient() {
  const { receipts: all } = useAppData();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const receipts = useMemo(() => {
    if (!q) return all;
    return all.filter(
      (r) =>
        r.fullNumber.toLowerCase().includes(q) ||
        r.payerName.toLowerCase().includes(q) ||
        (r.purpose?.toLowerCase().includes(q) ?? false)
    );
  }, [all, q]);

  return (
    <div>
      <PageHeader
        title="Receipts"
        description={
          receipts.length
            ? `${receipts.length} recent · reprint any receipt`
            : "Reprint any receipt after collection"
        }
        actions={<ExportXlsxButton kind="receipts" />}
      />

      <section className="bento overflow-hidden">
        <div className="border-b border-border/70 bg-cream/40 p-3 sm:p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search receipt no. or payer"
              aria-label="Search receipts"
              className="h-11 min-h-11 flex-1 rounded-full border border-input bg-white px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-maroon/25"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className={cn(
                  buttonVariants({ variant: "outline", size: "pill" }),
                  "min-h-11 shrink-0"
                )}
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        {receipts.length === 0 ? (
          <EmptyState
            className="rounded-none border-0 shadow-none"
            title={q ? "No receipts match" : "No receipts yet"}
            description={
              q
                ? "Try another receipt number or payer name."
                : "Record a tax payment from a member profile — the receipt will appear here."
            }
            action={
              <Link
                href={q ? "/receipts" : "/tax?status=OPEN"}
                className={cn(
                  buttonVariants({
                    variant: q ? "outline" : "yellow",
                    size: "pill",
                  }),
                  "min-h-11"
                )}
              >
                {q ? "Clear search" : "Collect tax"}
              </Link>
            }
          />
        ) : (
          <>
            <ul className="divide-y divide-border/60 md:hidden">
              {receipts.map((r) => (
                <li key={r.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-sm font-semibold">
                        {r.fullNumber}
                        {r.voidedAt ? (
                          <span className="ml-2 font-sans text-xs text-maroon">
                            Void
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 truncate font-medium">{r.payerName}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatReceiptDate(r.issuedOn)} ·{" "}
                        {paymentModeLabel(r.mode)}
                        {r.purpose ? ` · ${r.purpose}` : ""}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold tabular-nums">
                      {r.amountPaise != null
                        ? formatPaiseINR(r.amountPaise, { decimals: 0 })
                        : formatINRCompact(r.amountLegacy)}
                    </p>
                  </div>
                  <Link
                    href={`/receipts/${r.id}`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "pill" }),
                      "mt-3 flex min-h-11 w-full items-center justify-center"
                    )}
                  >
                    Reprint
                  </Link>
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-border/70 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Receipt</th>
                    <th className="px-4 py-3 font-medium">Payer</th>
                    <th className="px-4 py-3 font-medium">Purpose</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Mode</th>
                    <th className="px-4 py-3 text-right font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">
                      <span className="sr-only">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-border/50 transition-colors hover:bg-cream/40"
                    >
                      <td className="px-4 py-2.5 font-mono font-medium">
                        {r.fullNumber}
                        {r.voidedAt ? (
                          <span className="ml-2 font-sans text-xs text-maroon">
                            Void
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-2.5">{r.payerName}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {r.purpose || "—"}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">
                        {formatReceiptDate(r.issuedOn)}
                      </td>
                      <td className="px-4 py-2.5">
                        {paymentModeLabel(r.mode)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                        {r.amountPaise != null
                          ? formatPaiseINR(r.amountPaise, { decimals: 0 })
                          : formatINRCompact(r.amountLegacy)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Link
                          href={`/receipts/${r.id}`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                            "min-h-10 rounded-full px-4"
                          )}
                        >
                          Reprint
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}