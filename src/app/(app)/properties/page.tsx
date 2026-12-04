import { connection } from "next/server";
import { PageHeader } from "@/components/shared/page-header";
import { AddPropertyForm } from "@/components/properties/add-property-form";
import { CollectRentForm } from "@/components/properties/collect-rent-form";
import { buttonVariants } from "@/components/ui/button";
import { getRentTotals } from "@/lib/data/properties";
import { formatINRCompact } from "@/lib/money";
import { cn } from "@/lib/utils";

export const instant = false;

const TYPE_LABEL: Record<string, string> = {
  HOUSE: "House",
  SHOP: "Shop",
  MEDICAL_SHOP: "Medical shop",
  CHAVADI: "Chavadi",
  OTHER: "Other",
};

export default async function PropertiesPage() {
  await connection();
  const data = await getRentTotals(new Date());

  return (
    <div>
      <PageHeader
        title="Properties & rent"
        description="Add houses and shops, then collect rent as it comes in"
        actions={
          <a
            href="#add-property"
            className={cn(
              buttonVariants({ variant: "yellow", size: "pill" }),
              "min-h-11"
            )}
          >
            + Add property
          </a>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <section className="bento p-4 sm:p-5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Properties
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            {data.count}
          </p>
        </section>
        <section className="bento p-4 sm:p-5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Paid (on books)
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            {formatINRCompact(data.paid)}
          </p>
        </section>
        <section className="bento bg-brand-yellow p-4 text-brand-yellow-foreground sm:p-5">
          <p className="text-xs font-medium tracking-wide uppercase">
            Outstanding
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight">
            {formatINRCompact(data.outstanding)}
          </p>
        </section>
      </div>

      <div className="page-grid mt-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          {data.rows.length === 0 ? (
            <section className="bento p-6 sm:p-8">
              <h2 className="text-lg font-semibold">No properties yet</h2>
              <p className="mt-2 max-w-md text-sm text-muted-foreground">
                Add a property and tenant with monthly rent on the right — then
                record each month’s collection.
              </p>
            </section>
          ) : (
            data.rows.map((row) => (
              <section key={row.property.id} className="bento p-5 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      {TYPE_LABEL[row.property.type] ?? row.property.type}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold">
                      {row.property.name}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Tenant: {row.lease?.tenantName ?? "—"}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-xs text-muted-foreground">Monthly rent</p>
                    <p className="text-2xl font-bold tabular-nums">
                      {row.currentRent != null
                        ? formatINRCompact(row.currentRent)
                        : "—"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-cream/80 px-4 py-3">
                    <p className="text-xs text-muted-foreground">Due</p>
                    <p className="font-semibold tabular-nums">
                      {formatINRCompact(row.due)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-cream/80 px-4 py-3">
                    <p className="text-xs text-muted-foreground">Paid</p>
                    <p className="font-semibold tabular-nums">
                      {formatINRCompact(row.paid)}
                    </p>
                  </div>
                  <div
                    className={cn(
                      "rounded-2xl px-4 py-3",
                      row.outstanding > 0
                        ? "bg-maroon/10 text-maroon"
                        : "bg-brand-green/10 text-brand-green"
                    )}
                  >
                    <p className="text-xs opacity-80">Outstanding</p>
                    <p className="font-semibold tabular-nums">
                      {formatINRCompact(row.outstanding)}
                    </p>
                  </div>
                </div>

                {row.lease ? (
                  <div className="mt-5 border-t border-border/60 pt-4">
                    <p className="mb-3 text-sm font-semibold">Collect rent</p>
                    <CollectRentForm
                      leaseId={row.lease.id}
                      defaultAmount={
                        row.currentRent != null
                          ? String(row.currentRent)
                          : undefined
                      }
                    />
                  </div>
                ) : null}

                {row.recentPayments && row.recentPayments.length > 0 ? (
                  <div className="mt-4 overflow-x-auto">
                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                      Recent payments
                    </p>
                    <table className="w-full min-w-[400px] text-left text-sm">
                      <thead className="text-xs text-muted-foreground">
                        <tr>
                          <th className="py-1 font-medium">Rent month</th>
                          <th className="py-1 font-medium">Paid on</th>
                          <th className="py-1 text-right font-medium">Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {row.recentPayments.map((p) => (
                          <tr key={p.id} className="border-t border-border/60">
                            <td className="py-1.5">
                              {new Intl.DateTimeFormat("en-IN", {
                                month: "short",
                                year: "numeric",
                              }).format(p.rentMonth)}
                            </td>
                            <td className="py-1.5 text-muted-foreground">
                              {new Intl.DateTimeFormat("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              }).format(p.paidOn)}
                            </td>
                            <td className="py-1.5 text-right font-medium tabular-nums">
                              {formatINRCompact(p.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </section>
            ))
          )}
        </div>

        <section id="add-property" className="bento h-fit p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Add property</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Property + tenant + monthly rent in one step.
          </p>
          <div className="mt-4">
            <AddPropertyForm />
          </div>
        </section>
      </div>
    </div>
  );
}
