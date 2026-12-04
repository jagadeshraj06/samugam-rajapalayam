"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { AddMemberForm } from "@/components/members/add-member-form";
import { MemberStatusBadge } from "@/components/members/member-status-badge";
import { DueStatusEditor } from "@/components/members/due-status-editor";
import { useAppData } from "@/components/app-data/use-app-data";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { initials } from "@/lib/auth-shared";
import { formatMemberId } from "@/lib/member-id";
import { formatPaiseINR } from "@/lib/money-paise";
import { ExportXlsxButton } from "@/components/shared/export-xlsx-button";
import { cn } from "@/lib/utils";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "paid", label: "Tax paid" },
  { id: "pending", label: "Tax pending" },
] as const;

export function MembersClient() {
  const data = useAppData();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [taxFilter, setTaxFilter] = useState<
    "all" | "paid" | "pending"
  >(
    searchParams.get("tax") === "paid" || searchParams.get("tax") === "pending"
      ? (searchParams.get("tax") as "paid" | "pending")
      : "all"
  );

  const rows = useMemo(() => {
    let list = data.members;
    const term = q.trim().toLowerCase();
    if (term) {
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(term) ||
          (m.phone ?? "").includes(term) ||
          (m.remark ?? "").toLowerCase().includes(term) ||
          (m.memberNo != null &&
            formatMemberId(m.memberNo).toLowerCase().includes(term))
      );
    }
    if (taxFilter === "paid") list = list.filter((m) => m.taxPaid);
    if (taxFilter === "pending") {
      list = list.filter(
        (m) =>
          !m.taxPaid &&
          (m.dueStatus === "PENDING" ||
            m.dueStatus === "PARTIAL" ||
            m.dueStatus === "OVERDUE" ||
            m.dueStatus == null)
      );
    }
    return list;
  }, [data.members, q, taxFilter]);

  return (
    <div>
      <PageHeader
        title="Members"
        description={`${data.members.length} in register · open a member to collect tax and print receipts`}
        actions={
          <div className="flex flex-wrap gap-2">
            <ExportXlsxButton kind="member-register" size="sm" />
            <a
              href="#add"
              className={cn(
                buttonVariants({ variant: "yellow", size: "pill" }),
                "min-h-11"
              )}
            >
              + Add member
            </a>
          </div>
        }
      />

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="bento min-w-0 p-5 sm:p-6">
          <div className="space-y-3">
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name, phone or MEM-ID"
              className="h-11 min-h-11 w-full rounded-full border-input bg-cream/40 px-4"
            />
            <div className="flex gap-1.5 overflow-x-auto pb-0.5">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTaxFilter(f.id)}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                    taxFilter === f.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-cream text-muted-foreground hover:text-foreground"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {rows.length === 0 ? (
            <EmptyState
              className="mt-4 border-0 bg-cream/50 shadow-none"
              title="No members match"
              description="Clear the search or filters, or add a new member on the right."
              action={
                <a
                  href="#add"
                  className={cn(
                    buttonVariants({ variant: "yellow", size: "pill" }),
                    "min-h-11"
                  )}
                >
                  Add member
                </a>
              }
            />
          ) : (
            <ul className="mt-5 divide-y divide-border/70">
              {rows.map((m) => {
                const needsCollect =
                  m.outstandingPaise != null && BigInt(m.outstandingPaise) > 0n;
                return (
                  <li
                    key={m.id}
                    className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <Link
                      href={`/members/${m.id}`}
                      className="flex min-w-0 items-center gap-3"
                    >
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-maroon text-xs font-semibold text-white">
                        {initials(m.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{m.name}</p>
                        <p className="truncate text-sm text-muted-foreground">
                          {formatMemberId(m.memberNo)}
                          {m.phone ? ` · ${m.phone}` : ""}
                          {needsCollect
                            ? ` · ${formatPaiseINR(m.outstandingPaise!, { decimals: 0 })} due`
                            : ""}
                          {m.openingBalancePaise &&
                          BigInt(m.openingBalancePaise) > 0n
                            ? " · opening"
                            : ""}
                        </p>
                      </div>
                    </Link>
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      {m.status !== "ACTIVE" ? (
                        <MemberStatusBadge status={m.status} />
                      ) : (
                        <DueStatusEditor
                          dueId={(() => {
                            const profile = data.memberProfiles[m.id];
                            const fy = data.dashboard.financialYear;
                            return profile?.dues.find(
                              (d) => d.kind === "TAX" && d.taxYear === fy
                            )?.id;
                          })()}
                          status={m.dueStatus}
                        />
                      )}
                      {needsCollect ? (
                        <Link
                          href={`/members/${m.id}?tab=pay`}
                          className={cn(
                            buttonVariants({ variant: "yellow", size: "sm" }),
                            "min-h-11 rounded-full px-5"
                          )}
                        >
                          Collect
                        </Link>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section id="add" className="bento h-fit p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Add new member</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Creates the member, this year’s tax due, then opens their profile.
          </p>
          <div className="mt-4">
            <AddMemberForm />
          </div>
        </section>
      </div>
    </div>
  );
}