import Link from "next/link";
import { notFound } from "next/navigation";
import { BrandMark } from "@/components/layout/brand";
import { PrintButton } from "@/components/shared/print-button";
import { buttonVariants } from "@/components/ui/button";
import { getSettings } from "@/lib/data/settings";
import { formatINR } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const instant = false;

export default async function ReceiptPrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [receipt, settings] = await Promise.all([
    prisma.receipt.findUnique({ where: { id } }),
    getSettings(),
  ]);
  if (!receipt) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex gap-2 print:hidden">
        <Link
          href="/tax"
          className={cn(
            buttonVariants({ variant: "outline", size: "pill" })
          )}
        >
          Back
        </Link>
        <PrintButton />
      </div>

      <article className="receipt-sheet bento min-h-[70vh] p-8 print:rounded-none print:border print:shadow-none">
        <header className="border-b border-border pb-4">
          <div className="flex items-start gap-3">
            <BrandMark className="size-14 rounded-lg" />
            <div className="min-w-0">
              <p className="font-tamil text-xl font-bold">
                {settings.communityName}
              </p>
              <p className="text-sm text-muted-foreground">
                {settings.address || "Rajapalayam"}
              </p>
              <p className="mt-3 text-sm">
                Receipt{" "}
                <span className="font-mono font-semibold">
                  {receipt.fullNumber}
                </span>
              </p>
            </div>
          </div>
        </header>

        <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Received from</dt>
            <dd className="text-lg font-semibold">{receipt.payerName}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Date</dt>
            <dd className="font-medium">
              {new Intl.DateTimeFormat("en-IN", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              }).format(receipt.issuedOn)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Amount</dt>
            <dd className="text-2xl font-bold">
              {formatINR(Number(receipt.amount), { decimals: 2 })}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Purpose</dt>
            <dd className="font-medium">{receipt.purpose || "—"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Mode</dt>
            <dd className="font-medium">{receipt.mode}</dd>
          </div>
        </dl>

        <footer className="mt-16 flex justify-between text-sm text-muted-foreground">
          <span>Cashier</span>
          <span>Signature</span>
        </footer>
      </article>
    </div>
  );
}
