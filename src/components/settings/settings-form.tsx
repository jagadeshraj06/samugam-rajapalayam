"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { updateSettingsAction } from "@/lib/actions/settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type SettingsValues = {
  communityName: string;
  communityNameEn?: string;
  address: string;
  contactPhone: string;
  contactEmail: string;
  receiptPrefix: string;
  expenseVoucherPrefix: string;
  nextReceiptNumber: number;
  interestRateMonthlyPercent: number;
  interestPostMonths: number;
  backupFrequency: string;
  backupTime: string;
  backupRetainDays: number;
  deathContributionRupees: number;
};

export function SettingsForm({ values }: { values: SettingsValues }) {
  const [pending, start] = useTransition();
  const [form, setForm] = useState(values);

  function set<K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const result = await updateSettingsAction({
        communityName: form.communityName,
        communityNameEn: form.communityNameEn ?? "",
        address: form.address,
        contactPhone: form.contactPhone,
        contactEmail: form.contactEmail,
        logoUrl: "",
        signatureUrl: "",
        receiptPrefix: form.receiptPrefix,
        expenseVoucherPrefix: form.expenseVoucherPrefix,
        interestRateMonthlyPercent: form.interestRateMonthlyPercent,
        interestPostMonths: form.interestPostMonths,
        backupFrequency: form.backupFrequency,
        backupTime: form.backupTime,
        backupRetainDays: form.backupRetainDays,
        deathContributionRupees: form.deathContributionRupees,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Settings saved.");
    });
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Community name" value={form.communityName} onChange={(v) => set("communityName", v)} className="sm:col-span-2" />
        <Field label="Address" value={form.address} onChange={(v) => set("address", v)} className="sm:col-span-2" />
        <Field label="Contact number" value={form.contactPhone} onChange={(v) => set("contactPhone", v)} />
        <Field label="Email" value={form.contactEmail} onChange={(v) => set("contactEmail", v)} />
        <Field label="Receipt prefix" value={form.receiptPrefix} onChange={(v) => set("receiptPrefix", v)} />
        <Field label="Expense voucher prefix" value={form.expenseVoucherPrefix} onChange={(v) => set("expenseVoucherPrefix", v)} />
        <Field
          label="Interest % per month (e.g. 2.5)"
          value={String(form.interestRateMonthlyPercent)}
          onChange={(v) => set("interestRateMonthlyPercent", Number(v) || 0)}
        />
        <Field
          label="Interest post months"
          type="number"
          value={String(form.interestPostMonths)}
          onChange={(v) => set("interestPostMonths", Number(v) || 3)}
        />
        <Field label="Backup frequency" value={form.backupFrequency} onChange={(v) => set("backupFrequency", v)} />
        <Field label="Backup time" value={form.backupTime} onChange={(v) => set("backupTime", v)} />
        <Field
          label="Keep backups (days)"
          type="number"
          value={String(form.backupRetainDays)}
          onChange={(v) => set("backupRetainDays", Number(v) || 30)}
        />
        <Field
          label="Death fund per member (₹)"
          type="number"
          value={String(form.deathContributionRupees)}
          onChange={(v) => set("deathContributionRupees", Number(v) || 0)}
          className="sm:col-span-2"
        />
      </div>
      <p className="text-xs text-muted-foreground">
        When you record a member as deceased, this amount is added to each remaining
        active member&apos;s balance for the current campaign.
      </p>
      <p className="text-xs text-muted-foreground">
        Next receipt number is managed automatically when receipts are issued
        (currently {values.nextReceiptNumber}).
      </p>
      <Button type="submit" variant="yellow" size="pill" disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  className?: string;
}) {
  const id = label.replace(/\s+/g, "-").toLowerCase();
  return (
    <div className={`space-y-2 ${className ?? ""}`}>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 rounded-2xl bg-cream/50 px-4"
      />
    </div>
  );
}
