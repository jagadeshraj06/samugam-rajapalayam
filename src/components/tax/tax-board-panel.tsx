"use client";

import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { DueStatusEditor } from "@/components/members/due-status-editor";
import { buttonVariants } from "@/components/ui/button";
import { generateMissingDuesAction } from "@/lib/actions/dues";
import { taxCategoryLabel } from "@/lib/labels";
import { formatPaiseINR } from "@/lib/money-paise";
import {
  computeTaxFilterCounts,
  filterTaxRowsByStatus,
  searchTaxRows,
  type TaxBoardRowClient,
  type TaxBoardStatusFilter,
} from "@/lib/tax-board-filter";
import { cn } from "@/lib/utils";

const FILTERS = [
  { id: "ALL", label: "All" },
  { id: "OPEN", label: "Unpaid" },
  { id: "PARTIAL", label: "Partial" },
  { id: "PENDING", label: "Not started" },
  { id: "PAID", label: "Paid" },
  { id: "OVERDUE", label: "Overdue" },
] as const;

function parseStatus(value: string | undefined): TaxBoardStatusFilter {
  const s = (value ?? "ALL").toUpperCase();
  if (
    s === "OPEN" ||
    s === "PAID" ||
    s === "PARTIAL" ||
    s === "PENDING" ||
    s === "OVERDUE" ||
    s === "WAIVED"
  ) {
    return s;
  }
  return "ALL";
}

function syncUrl(status: TaxBoardStatusFilter, q: string) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (status === "ALL") url.searchParams.delete("status");
  else url.searchParams.set("status", status);
  if (q.trim()) url.searchParams.set("q", q.trim());
  else url.searchParams.delete("q");
  window.history.replaceState(null, "", url.toString());
}

export function TaxBoardPanel({
  rows,
  memberCount,
  initialStatus,
  initialQ,
}: {
  rows: TaxBoardRowClient[];
  memberCount: number;
  initialStatus?: string;
  initialQ?: string;
}) {
  const [status, setStatus] = useState<TaxBoardStatusFilter>(() =>
    parseStatus(initialStatus)
  );
  const [q, setQ] = useState(initialQ ?? "");

  const applyStatus = useCallback((id: TaxBoardStatusFilter) => {
    setStatus(id);
    syncUrl(id, q);
  }, [q]);

  const clearSearch = useCallback(() => {
    setQ("");
    syncUrl(status, "");
  }, [status]);

  const searched = useMemo(() => searchTaxRows(rows, q), [rows, q]);
  const filterCounts = useMemo(
    () => computeTaxFilterCounts(searched),
    [searched]
  );
  const visible = useMemo(
    () => filterTaxRowsByStatus(searched, status),
    [searched, status]
  );

  const hasQuery = Boolean(q.trim());

  return (
    <section className="bento mt-4 overflow-hidden">
      <div className="border-b border-border/70 bg-cream/40 p-3 sm:p-4">
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
          <input
            value={q}
            onChange={(e) => {
              const next = e.target.value;
              setQ(next);
              syncUrl(status, next);
            }}
            placeholder="Search name, phone or MEM-ID"
            aria-label="Search tax board"
            className="h-11 min-h-11 w-full min-w-0 flex-1 rounded-full border border-input bg-white px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-maroon/25"
          />
          {hasQuery ? (
            <button
              type="button"
              onClick={clearSearch}
              className={cn(
                buttonVariants({ variant: "outline", size: "pill" }),
                "min-h-11 shrink-0"
              )}
            >
              Clear
            </button>
          ) : null}
        </div>

        <div
          className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5"
          role="tablist"
          aria-label="Tax status filters"
        >
          {FILTERS.map((f) => {
            const count =
              f.id === "ALL"
                ? filterCounts.all
                : f.id === "OPEN"
                  ? filterCounts.open
                  : f.id === "PARTIAL"
                    ? filterCounts.partial
                    : f.id === "PENDING"
                      ? filterCounts.pending
                      : f.id === "PAID"
                        ? filterCounts.paid
                        : filterCounts.overdue;
            const selected = status === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => applyStatus(f.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-colors",
                  selected
                    ? "bg-primary text-primary-foreground"
                    : "bg-white text-muted-foreground hover:bg-white/80 hover:text-foreground"
                )}
              >
                {f.label}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                    selected
                      ? "bg-white/20 text-primary-foreground"
                      : "bg-cream text-muted-foreground"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Showing{" "}
          <span className="font-semibold text-foreground">{visible.length}</span>{" "}
          of {filterCounts.all}
          {hasQuery ? " matching search" : " dues"}
          {status !== "ALL"
            ? ` · ${FILTERS.find((f) => f.id === status)?.label ?? status}`
            : ""}
        </p>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          className="rounded-none border-0 shadow-none"
          title={memberCount === 0 ? "No tax dues yet" : "No matches"}
          description={
            memberCount === 0
              ? "Add members, then generate dues for this campaign."
              : "Try another status filter or clear the search."
          }
          action={
            memberCount === 0 ? (
              <div className="flex flex-wrap justify-center gap-2">
                <Link
                  href="/members#add"
                  className={cn(
                    buttonVariants({ variant: "yellow", size: "pill" }),
                    "min-h-11"
                  )}
                >
                  Add member
                </Link>
                <form action={generateMissingDuesAction}>
                  <button
                    type="submit"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "pill" }),
                      "min-h-11"
                    )}
                  >
                    Generate dues
                  </button>
                </form>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setStatus("ALL");
                  clearSearch();
                }}
                className={cn(
                  buttonVariants({ variant: "outline", size: "pill" }),
                  "min-h-11"
                )}
              >
                Reset filters
              </button>
            )
          }
        />
      ) : (
        <>
          <ul className="divide-y divide-border/60 md:hidden">
            {visible.map((r) => (
              <TaxRowCard key={r.dueId} row={r} />
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-border/70 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 text-right font-medium">Due</th>
                  <th className="px-4 py-3 text-right font-medium">Collected</th>
                  <th className="px-4 py-3 text-right font-medium">
                    Outstanding
                  </th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <TaxRowTable key={r.dueId} row={r} />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function TaxRowCard({ row: r }: { row: TaxBoardRowClient }) {
  const unpaid = BigInt(r.outstandingPaise) > 0n;
  return (
    <li className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/members/${r.memberId}`}
            className="font-semibold hover:underline"
          >
            {r.name}
          </Link>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {r.displayId}
            {r.phone ? ` · ${r.phone}` : ""}
            {" · "}
            {taxCategoryLabel(r.taxCategory)}
          </p>
        </div>
        <DueStatusEditor dueId={r.dueId} status={r.status} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-2xl bg-cream/80 px-2 py-2">
          <p className="text-muted-foreground">Due</p>
          <p className="mt-0.5 font-semibold tabular-nums">
            {formatPaiseINR(r.amountPaise, { decimals: 0 })}
          </p>
        </div>
        <div className="rounded-2xl bg-cream/80 px-2 py-2">
          <p className="text-muted-foreground">Paid</p>
          <p className="mt-0.5 font-semibold tabular-nums text-brand-green">
            {formatPaiseINR(r.collectedPaise, { decimals: 0 })}
          </p>
        </div>
        <div className="rounded-2xl bg-cream/80 px-2 py-2">
          <p className="text-muted-foreground">Left</p>
          <p className="mt-0.5 font-semibold tabular-nums">
            {formatPaiseINR(r.outstandingPaise, { decimals: 0 })}
          </p>
        </div>
      </div>
      {unpaid ? (
        <Link
          href={`/members/${r.memberId}?tab=pay`}
          className={cn(
            buttonVariants({ variant: "yellow", size: "pill" }),
            "mt-3 flex min-h-11 w-full items-center justify-center"
          )}
        >
          Collect {formatPaiseINR(r.outstandingPaise, { decimals: 0 })}
        </Link>
      ) : null}
    </li>
  );
}

function TaxRowTable({ row: r }: { row: TaxBoardRowClient }) {
  const unpaid = BigInt(r.outstandingPaise) > 0n;
  return (
    <tr className="border-b border-border/50 transition-colors hover:bg-cream/40">
      <td className="px-4 py-3">
        <Link
          href={`/members/${r.memberId}`}
          className="font-medium hover:underline"
        >
          {r.displayId} · {r.name}
        </Link>
        <p className="text-xs text-muted-foreground">
          {r.phone || r.remark || "—"}
        </p>
      </td>
      <td className="px-4 py-3 text-muted-foreground">
        {taxCategoryLabel(r.taxCategory)}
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
        <DueStatusEditor dueId={r.dueId} status={r.status} />
      </td>
      <td className="px-4 py-3 text-right">
        {unpaid ? (
          <Link
            href={`/members/${r.memberId}?tab=pay`}
            className={cn(
              buttonVariants({ variant: "yellow", size: "sm" }),
              "min-h-10 rounded-full px-4"
            )}
          >
            Collect
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </td>
    </tr>
  );
}