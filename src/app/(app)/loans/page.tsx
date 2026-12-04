import { connection } from "next/server";
import { PageHeader } from "@/components/shared/page-header";
import { AddLoanForm } from "@/components/loans/add-loan-form";
import {
  LoanRepaymentMiniForm,
  PostInterestButton,
} from "@/components/loans/loan-actions";
import { ExportXlsxButton } from "@/components/shared/export-xlsx-button";
import { buttonVariants } from "@/components/ui/button";
import { listLoans } from "@/lib/data/loans";
import { formatINRCompact } from "@/lib/money";
import { cn } from "@/lib/utils";

export const instant = false;

export default async function LoansPage() {
  await connection();
  const data = await listLoans();

  return (
    <div>
      <PageHeader
        title="Loans & interest"
        description={`வட்டி கணக்கு · ${data.rate * 100}% / month · posted every ${data.months} months`}
        actions={
          <div className="flex flex-wrap gap-2">
            <ExportXlsxButton kind="loans" />
            <a
              href="#add-loan"
              className={cn(
                buttonVariants({ variant: "yellow", size: "pill" }),
                "min-h-11"
              )}
            >
              + Add loan
            </a>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <section className="bento p-4 sm:p-5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Principal
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            {formatINRCompact(data.totals.principal)}
          </p>
        </section>
        <section className="bento p-4 sm:p-5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Interest accrued
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            {formatINRCompact(data.totals.interest)}
          </p>
        </section>
        <section className="bento bg-brand-yellow p-4 text-brand-yellow-foreground sm:p-5">
          <p className="text-xs font-medium tracking-wide uppercase">
            After next quarter
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            {formatINRCompact(data.totals.nextQuarter)}
          </p>
        </section>
      </div>

      <div className="page-grid mt-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="bento overflow-hidden">
          {data.rows.length === 0 ? (
            <div className="p-6 sm:p-8">
              <h2 className="text-lg font-semibold">No loans yet</h2>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Add a borrower and principal on the right. Interest is tracked
                from the settings rate.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile */}
              <ul className="divide-y divide-border/60 md:hidden">
                {data.rows.map((l) => (
                  <li key={l.id} className="p-4">
                    <p className="font-semibold">{l.borrowerName}</p>
                    <div className="mt-2 grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="rounded-2xl bg-cream/80 px-2 py-2">
                        <p className="text-muted-foreground">அசல்</p>
                        <p className="mt-0.5 font-semibold tabular-nums">
                          {formatINRCompact(l.principal)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-cream/80 px-2 py-2">
                        <p className="text-muted-foreground">வட்டி</p>
                        <p className="mt-0.5 font-semibold tabular-nums">
                          {formatINRCompact(l.interest)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-cream/80 px-2 py-2">
                        <p className="text-muted-foreground">Next</p>
                        <p className="mt-0.5 font-semibold tabular-nums">
                          {formatINRCompact(l.nextQuarter)}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <PostInterestButton loanId={l.id} />
                    </div>
                    <LoanRepaymentMiniForm loanId={l.id} />
                  </li>
                ))}
              </ul>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-border/70 text-xs text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Borrower</th>
                      <th className="px-4 py-3 text-right font-medium">அசல்</th>
                      <th className="px-4 py-3 text-right font-medium">வட்டி</th>
                      <th className="px-4 py-3 text-right font-medium">
                        Next quarter
                      </th>
                      <th className="px-4 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((l) => (
                      <tr
                        key={l.id}
                        className="border-b border-border/50 hover:bg-cream/40"
                      >
                        <td className="px-4 py-2.5 font-medium">
                          {l.borrowerName}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {formatINRCompact(l.principal)}
                        </td>
                        <td className="px-4 py-2.5 text-right tabular-nums">
                          {formatINRCompact(l.interest)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                          {formatINRCompact(l.nextQuarter)}
                        </td>
                        <td className="px-4 py-2.5">
                          <PostInterestButton loanId={l.id} />
                          <LoanRepaymentMiniForm loanId={l.id} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <section id="add-loan" className="bento h-fit p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Add loan</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Record principal disbursed to a borrower.
          </p>
          <div className="mt-4">
            <AddLoanForm />
          </div>
        </section>
      </div>
    </div>
  );
}
