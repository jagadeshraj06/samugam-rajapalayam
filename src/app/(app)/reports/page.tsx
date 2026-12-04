import Link from "next/link";
import { connection } from "next/server";
import { PageHeader } from "@/components/shared/page-header";
import { getDashboardStats } from "@/lib/data/dashboard";
import { getTaxBoard } from "@/lib/data/tax-board";
import { listLoans } from "@/lib/data/loans";
import { getFestivalSummary } from "@/lib/data/festivals";
import { getRentTotals } from "@/lib/data/properties";
import { formatINRCompact } from "@/lib/money";
import { formatPaiseINR } from "@/lib/money-paise";
import { buttonVariants } from "@/components/ui/button";
import { ExportXlsxButton } from "@/components/shared/export-xlsx-button";
import { PrintButton } from "@/components/shared/print-button";
import { cn } from "@/lib/utils";

export const instant = false;

export default async function ReportsPage() {
  await connection();
  const [stats, tax, loans, festival, rent] = await Promise.all([
    getDashboardStats(),
    getTaxBoard({ status: "ALL" }),
    listLoans(),
    getFestivalSummary(),
    getRentTotals(new Date()),
  ]);

  const cards = [
    {
      title: "Income & expenditure",
      body: `Income ${formatINRCompact(stats.ledgerIncome)} · Expense ${formatINRCompact(stats.ledgerExpense)} · Balance ${formatINRCompact(stats.ledgerIncome - stats.ledgerExpense)}`,
      href: "/ledger",
    },
    {
      title: "Tax paid / pending",
      body: `Collected ${formatPaiseINR(tax.totals.collectedPaise, { decimals: 0 })} · Outstanding ${formatPaiseINR(tax.totals.outstandingPaise, { decimals: 0 })} · Paid ${tax.totals.paid} · Open ${tax.totals.pending}`,
      href: "/tax",
    },
    {
      title: "Member register",
      body: `${stats.memberCount} active members · open profiles for statements`,
      href: "/members",
    },
    {
      title: "Rent outstanding",
      body: `Tenants ${rent.count} · Paid ${formatINRCompact(rent.paid)} · Outstanding ${formatINRCompact(rent.outstanding)}`,
      href: "/properties",
    },
    {
      title: "Loan interest",
      body: `Principal ${formatINRCompact(loans.totals.principal)} · Interest ${formatINRCompact(loans.totals.interest)}`,
      href: "/loans",
    },
    {
      title: "Festival summary",
      body: festival
        ? `Items ${formatINRCompact(festival.sum)} · Sheet ${festival.budget != null ? formatINRCompact(festival.budget) : "—"}`
        : "No festival data",
      href: "/festivals",
    },
    {
      title: "Receipts",
      body: "Reprint history · payment acknowledgements",
      href: "/receipts",
    },
    {
      title: "Payment modes",
      body: "Cash, bank, UPI and other modes — see Income book",
      href: "/ledger",
    },
  ];

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Summaries aligned with books · print this page"
        actions={<PrintButton label="Print reports" />}
      />
      <section className="bento mb-4 p-5 sm:p-6 print:hidden">
        <h2 className="text-lg font-semibold">Download copies for files</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Match your old books: register, tax, வரவு செலவு, cashbook, receipts,
          loans, festival.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <ExportXlsxButton kind="member-register" />
          <ExportXlsxButton kind="members" label="Members + dues" />
          <ExportXlsxButton kind="tax" />
          <ExportXlsxButton kind="ledger" />
          <ExportXlsxButton kind="cashbook" />
          <ExportXlsxButton kind="receipts" />
          <ExportXlsxButton kind="loans" />
          <ExportXlsxButton kind="festival" />
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 print:grid-cols-2">
        {cards.map((c) => (
          <section key={c.title} className="bento p-6">
            <h2 className="text-lg font-semibold">{c.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{c.body}</p>
            <Link
              href={c.href}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "mt-5 min-h-11 rounded-full print:hidden"
              )}
            >
              Open
            </Link>
          </section>
        ))}
      </div>
    </div>
  );
}
