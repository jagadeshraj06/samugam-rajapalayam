import { PageHeader } from "@/components/shared/page-header";
import { AddLedgerEntryForm } from "@/components/ledger/add-ledger-entry-form";
import { ExportXlsxButton } from "@/components/shared/export-xlsx-button";
import { listLedgerEntries } from "@/lib/data/ledger";
import { formatINRCompact } from "@/lib/money";
import { cn } from "@/lib/utils";

export const instant = false;

export default async function LedgerPage() {
  const data = await listLedgerEntries({ limit: 500 });

  return (
    <div>
      <PageHeader
        title="Income"
        description={`${data.count} entries · வரவு செலவு · add rows or export cashbook`}
        actions={
          <div className="flex flex-wrap gap-2">
            <ExportXlsxButton kind="ledger" />
            <ExportXlsxButton kind="cashbook" label="Download cashbook" />
          </div>
        }
      />

      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
        <div className="grid gap-4 md:grid-cols-3">
          <section className="bento bg-brand-green p-5 text-white">
            <p className="text-sm opacity-90">Income</p>
            <p className="mt-2 text-3xl font-bold">
              {formatINRCompact(data.income)}
            </p>
          </section>
          <section className="bento bg-maroon p-5 text-white">
            <p className="text-sm opacity-90">Expense</p>
            <p className="mt-2 text-3xl font-bold">
              {formatINRCompact(data.expense)}
            </p>
          </section>
          <section className="bento p-5 md:col-span-1">
            <p className="text-sm text-muted-foreground">Balance</p>
            <p
              className={cn(
                "mt-2 text-3xl font-bold",
                data.balance < 0 ? "text-maroon" : "text-brand-green"
              )}
            >
              {formatINRCompact(data.balance)}
            </p>
          </section>
        </div>

        <section id="add-entry" className="bento h-fit p-5 sm:p-6">
          <h2 className="text-lg font-semibold">New வரவு / பற்று</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Same as your வரவு செலவு sheet — income or expense with date.
          </p>
          <div className="mt-4">
            <AddLedgerEntryForm />
          </div>
        </section>
      </div>

      <section className="bento mt-4 overflow-x-auto ring-1 ring-border/35">
        <table className="data-table min-w-[720px]">
          <colgroup>
            <col className="dt-date" />
            <col className="dt-party" />
            <col className="dt-category" />
            <col className="dt-money" />
            <col className="dt-money" />
            <col className="dt-money" />
          </colgroup>
          <thead>
            <tr>
              <th>Date</th>
              <th>Party</th>
              <th>Category</th>
              <th className="text-right">Income</th>
              <th className="text-right">Expense</th>
              <th className="text-right">Balance</th>
            </tr>
          </thead>
          <tbody>
            {data.entries.map((e) => (
              <tr key={e.id}>
                <td className="muted whitespace-nowrap">
                  {e.hasNoDate || !e.entryDate
                    ? "No date"
                    : new Intl.DateTimeFormat("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }).format(e.entryDate)}
                </td>
                <td className="font-medium">{e.partyName}</td>
                <td className="muted">{e.category?.name || "—"}</td>
                <td className="text-right">
                  {Number(e.income) ? formatINRCompact(Number(e.income)) : "—"}
                </td>
                <td className="text-right">
                  {Number(e.expense)
                    ? formatINRCompact(Number(e.expense))
                    : "—"}
                </td>
                <td className="text-right font-medium">
                  {formatINRCompact(e.balance)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}