"use client";

import { useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { TaxBoardPanel } from "@/components/tax/tax-board-panel";
import { useAppData } from "@/components/app-data/use-app-data";
import { buttonVariants } from "@/components/ui/button";
import { generateMissingDuesAction } from "@/lib/actions/dues";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import { formatPaiseINR } from "@/lib/money-paise";
import { ExportXlsxButton } from "@/components/shared/export-xlsx-button";
import { cn } from "@/lib/utils";

export function TaxClient() {
  const [pending, start] = useTransition();
  const data = useAppData();
  const searchParams = useSearchParams();
  const { tax, dashboard } = data;
  const pct =
    tax.totals.memberCount === 0
      ? 0
      : Math.round((tax.totals.paid / tax.totals.memberCount) * 100);

  return (
    <div>
      <PageHeader
        title="Tax"
        description={`${dashboard.campaignName} · collect and track member tax`}
        actions={
          <div className="flex flex-wrap gap-2">
            <ExportXlsxButton kind="tax" size="sm" />
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                start(async () => {
                  await generateMissingDuesAction();
                  scheduleAppDataRefresh();
                });
              }}
              className={cn(
                buttonVariants({ variant: "yellow", size: "pill" }),
                "min-h-11"
              )}
            >
              {tax.membersWithoutDue > 0
                ? `Generate dues · ${tax.membersWithoutDue} missing`
                : "Generate dues"}
            </button>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <section className="bento p-4 sm:p-5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Total due
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            {formatPaiseINR(tax.totals.duePaise, { decimals: 0 })}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {tax.totals.memberCount} members assessed
          </p>
        </section>
        <section className="bento bg-brand-green p-4 text-white sm:p-5">
          <p className="text-xs font-medium tracking-wide opacity-90 uppercase">
            Collected
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            {formatPaiseINR(tax.totals.collectedPaise, { decimals: 0 })}
          </p>
          <p className="mt-1 text-xs opacity-80">{tax.totals.paid} paid</p>
        </section>
        <section className="bento bg-brand-yellow p-4 text-brand-yellow-foreground sm:p-5">
          <p className="text-xs font-medium tracking-wide uppercase">
            Outstanding
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            {formatPaiseINR(tax.totals.outstandingPaise, { decimals: 0 })}
          </p>
          <p className="mt-1 text-xs opacity-80">{tax.openUnpaid} still unpaid</p>
        </section>
        <section className="bento flex items-center gap-4 p-4 sm:p-5">
          <div
            className="relative grid size-14 shrink-0 place-items-center rounded-full"
            style={{
              background: `conic-gradient(#0E770F ${pct}%, #ebe6dc 0)`,
            }}
            aria-hidden
          >
            <div className="grid size-10 place-items-center rounded-full bg-white text-sm font-bold">
              {pct}%
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Collection rate
            </p>
            <p className="mt-1 text-sm font-semibold leading-snug">
              {tax.totals.paid} paid · {tax.totals.partial} partial ·{" "}
              {tax.totals.pending} open
            </p>
          </div>
        </section>
      </div>

      <TaxBoardPanel
        rows={tax.rows}
        memberCount={tax.totals.memberCount}
        initialStatus={searchParams.get("status") ?? undefined}
        initialQ={searchParams.get("q") ?? undefined}
      />
    </div>
  );
}