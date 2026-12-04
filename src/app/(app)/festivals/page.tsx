import Link from "next/link";
import { connection } from "next/server";
import { PageHeader } from "@/components/shared/page-header";
import { CreateFestivalForm } from "@/components/festivals/create-festival-form";
import { AddFestivalLineItemForm } from "@/components/festivals/add-line-item-form";
import { ExportXlsxButton } from "@/components/shared/export-xlsx-button";
import { buttonVariants } from "@/components/ui/button";
import { getFestivalSummary, listFestivalEvents } from "@/lib/data/festivals";
import { financialYearLabel } from "@/lib/fy";
import { formatINRCompact } from "@/lib/money";
import { cn } from "@/lib/utils";

export const instant = false;

export default async function FestivalsPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  await connection();
  const { event: eventId } = await searchParams;
  const events = await listFestivalEvents();
  const data = await getFestivalSummary(eventId);

  return (
    <div>
      <PageHeader
        title="Festival accounts"
        description="Create an event, then add advances and settlements by hand"
        actions={
          <>
            <ExportXlsxButton
              kind="festival"
              size="pill"
              label="Download copy"
            />
            <a
              href="#new-festival"
              className={cn(
                buttonVariants({ variant: "yellow", size: "pill" }),
                "min-h-11"
              )}
            >
              + New festival
            </a>
          </>
        }
      />

      {events.length > 1 ? (
        <div className="mb-4 flex gap-1.5 overflow-x-auto pb-0.5">
          {events.map((e) => (
            <Link
              key={e.id}
              href={`/festivals?event=${e.id}`}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-2 text-sm font-medium",
                data?.event.id === e.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-white text-muted-foreground shadow-sm hover:text-foreground"
              )}
            >
              {e.name}
              <span className="ml-1.5 opacity-70">({e._count.lineItems})</span>
            </Link>
          ))}
        </div>
      ) : null}

      {!data ? (
        <div className="page-grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <section className="bento flex flex-col justify-center p-6 sm:p-8">
            <h2 className="text-lg font-semibold">No festival account yet</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Add a festival (Pongal, temple festival, etc.), then enter vendor
              advances and settlements as they happen.
            </p>
          </section>
          <section id="new-festival" className="bento p-5 sm:p-6">
            <h2 className="text-lg font-semibold">Create festival account</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Start with a name and optional budget.
            </p>
            <div className="mt-4">
              <CreateFestivalForm defaultFy={financialYearLabel()} />
            </div>
          </section>
        </div>
      ) : (
        <>
          <div className="relative z-0 grid gap-3 sm:grid-cols-3">
            <section className="bento p-4 sm:p-5">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Line items total
              </p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight">
                {formatINRCompact(data.sum)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.event.lineItems.length} entries
              </p>
            </section>
            <section className="bento p-4 sm:p-5">
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Budget
              </p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight">
                {data.budget != null ? formatINRCompact(data.budget) : "—"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {data.event.financialYear ?? "—"}
              </p>
            </section>
            <section
              className={cn(
                "bento p-4 sm:p-5",
                data.mismatch != null && data.mismatch !== 0
                  ? "bg-maroon text-white"
                  : ""
              )}
            >
              <p
                className={cn(
                  "text-xs font-medium tracking-wide uppercase",
                  data.mismatch != null && data.mismatch !== 0
                    ? "opacity-90"
                    : "text-muted-foreground"
                )}
              >
                vs budget
              </p>
              <p className="mt-1.5 text-2xl font-bold tracking-tight">
                {data.mismatch != null
                  ? formatINRCompact(data.mismatch)
                  : "—"}
              </p>
            </section>
          </div>

          <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section className="bento p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h2 className="text-lg font-semibold">{data.event.name}</h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    Line items · newest first
                  </p>
                </div>
              </div>

              {data.event.lineItems.length === 0 ? (
                <p className="mt-6 rounded-2xl bg-cream/80 px-4 py-6 text-center text-sm text-muted-foreground">
                  No line items yet. Add the first advance or settlement on the
                  right.
                </p>
              ) : (
                <ul className="mt-4 max-h-[28rem] space-y-0 overflow-y-auto">
                  {data.event.lineItems.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-3 border-b border-border/50 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">{item.vendorName}</p>
                        <p className="text-sm text-muted-foreground">
                          {item.description || "—"}
                          {item.isAdvance ? (
                            <span className="ml-2 rounded-full bg-brand-yellow/60 px-2 py-0.5 text-[11px] text-brand-yellow-foreground">
                              advance
                            </span>
                          ) : null}
                        </p>
                      </div>
                      <span className="shrink-0 font-semibold tabular-nums">
                        {formatINRCompact(Number(item.amount))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {data.vendorTotals.length > 0 ? (
                <div className="mt-6">
                  <h3 className="text-sm font-semibold">By vendor</h3>
                  <ul className="mt-2 space-y-2 text-sm">
                    {data.vendorTotals.slice(0, 20).map((v) => (
                      <li
                        key={v.vendor}
                        className="flex justify-between gap-3 border-b border-border/40 py-1.5"
                      >
                        <span className="truncate">{v.vendor}</span>
                        <span className="font-medium tabular-nums">
                          {formatINRCompact(v.total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>

            <div className="space-y-4">
              <section className="bento p-5 sm:p-6">
                <h2 className="text-lg font-semibold">Add line item</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Vendor payment, advance, or settlement.
                </p>
                <div className="mt-4">
                  <AddFestivalLineItemForm eventId={data.event.id} />
                </div>
              </section>
              <section id="new-festival" className="bento p-5 sm:p-6">
                <h2 className="text-lg font-semibold">New festival</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Start another event account.
                </p>
                <div className="mt-4">
                  <CreateFestivalForm defaultFy={financialYearLabel()} />
                </div>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
