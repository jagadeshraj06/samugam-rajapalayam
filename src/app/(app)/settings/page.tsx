import { PageHeader } from "@/components/shared/page-header";
import { DataImportGuide } from "@/components/settings/data-import-guide";
import { SettingsForm } from "@/components/settings/settings-form";
import { getSettings } from "@/lib/data/settings";

export const instant = false;

export default async function SettingsPage() {
  const s = await getSettings();

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Community profile, financial year, receipts and interest"
      />

      <div className="page-grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="bento p-5 sm:p-6">
          <h2 className="text-lg font-semibold">
            Community and receipt settings
          </h2>
          <div className="mt-5">
            <SettingsForm
              values={{
                communityName: s.communityName,
                communityNameEn: s.communityNameEn ?? "",
                address: s.address ?? "",
                contactPhone: s.contactPhone ?? "",
                contactEmail: s.contactEmail ?? "",
                receiptPrefix: s.receiptPrefix,
                expenseVoucherPrefix: s.expenseVoucherPrefix,
                nextReceiptNumber: s.nextReceiptNumber,
                interestRateMonthlyPercent: Number(s.interestRateMonthly) * 100,
                interestPostMonths: s.interestPostMonths,
                backupFrequency: s.backupFrequency,
                backupTime: s.backupTime,
                backupRetainDays: s.backupRetainDays,
                deathContributionRupees:
                  Number(s.deathContributionPaise) / 100,
              }}
            />
          </div>
        </section>

        <div className="space-y-4">
          <DataImportGuide />
          <aside className="bento h-fit bg-brand-yellow p-5 text-brand-yellow-foreground sm:p-6">
            <h2 className="font-semibold">Good to know</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Financial year runs 1 April to 31 March. Receipt numbers are
              assigned one at a time so two collections cannot share the same
              number.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
