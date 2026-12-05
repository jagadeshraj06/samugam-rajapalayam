"use client";

import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { useAppData } from "@/components/app-data/use-app-data";
import { buttonVariants } from "@/components/ui/button";
import { formatINRCompact } from "@/lib/money";
import { cn } from "@/lib/utils";

function greeting(date: Date) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function HomeClient() {
  const { dashboard: stats } = useAppData();
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(now);
  const pct =
    stats.assessedCount === 0
      ? 0
      : Math.round((stats.paidCount / stats.memberCount) * 100);

  return (
    <div>
      <PageHeader
        title={`${greeting(now)}, Admin`}
        description={`${today} · Tax, receipts and ledger from live books`}
      />

      <div className="grid gap-4 md:grid-cols-3">
        <section className="bento flex flex-col justify-between bg-maroon p-6 text-maroon-foreground md:min-h-44">
          <div>
            <p className="text-sm opacity-90">Tax collected</p>
            <p className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              {formatINRCompact(stats.collected)}
            </p>
          </div>
          <p className="mt-6 text-xs opacity-80">{stats.campaignName}</p>
        </section>

        <section className="bento flex flex-col justify-between p-6 md:min-h-44">
          <div>
            <p className="text-sm text-muted-foreground">Active members</p>
            <p className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              {stats.memberCount}
            </p>
          </div>
          <Link
            href="/members"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "mt-6 w-fit rounded-full"
            )}
          >
            View all
          </Link>
        </section>

        <section className="bento flex flex-col justify-between bg-brand-yellow p-6 text-brand-yellow-foreground md:min-h-44">
          <div>
            <p className="text-sm">Pending dues</p>
            <p className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              {formatINRCompact(stats.pendingAmount)}
            </p>
            <p className="mt-1 text-sm opacity-80">
              {stats.pendingDues} members
            </p>
          </div>
          <Link
            href="/pending"
            className={cn(
              buttonVariants({ variant: "default", size: "sm" }),
              "mt-6 w-fit rounded-full"
            )}
          >
            Review pending
          </Link>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className="bento flex items-center gap-5 p-6">
          <div
            className="relative grid size-24 place-items-center rounded-full"
            style={{
              background: `conic-gradient(#0E770F ${pct}%, #ebe6dc 0)`,
            }}
          >
            <div className="grid size-16 place-items-center rounded-full bg-white text-base font-bold">
              {pct}%
            </div>
          </div>
          <div>
            <h2 className="text-lg font-semibold">
              Tax collection · {stats.financialYear}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {stats.paidCount} of {stats.memberCount} paid
            </p>
            <Link
              href="/tax"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "mt-4 rounded-full"
              )}
            >
              Open tax
            </Link>
          </div>
        </section>

        <section className="bento p-6">
          <h2 className="text-lg font-semibold">Books snapshot</h2>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Ledger income</dt>
              <dd className="text-lg font-semibold">
                {formatINRCompact(stats.ledgerIncome)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Ledger expense</dt>
              <dd className="text-lg font-semibold">
                {formatINRCompact(stats.ledgerExpense)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Open loans</dt>
              <dd className="text-lg font-semibold">{stats.loanCount}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Interest due</dt>
              <dd className="text-lg font-semibold">
                {formatINRCompact(stats.loanInterest)}
              </dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link
              href="/ledger"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "rounded-full"
              )}
            >
              Income book
            </Link>
            <Link
              href="/loans"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "rounded-full"
              )}
            >
              Loans
            </Link>
            <Link
              href="/festivals"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "rounded-full"
              )}
            >
              Festival
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}