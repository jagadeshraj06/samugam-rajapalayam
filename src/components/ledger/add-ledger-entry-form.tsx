"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import {
  createLedgerEntryAction,
  type LedgerFormState,
} from "@/lib/actions/ledger";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: LedgerFormState = {};

const SUGGESTED_CATEGORIES = [
  "Home Rent",
  "Temple",
  "Festival",
  "Groceries",
  "EB Bill",
  "Salary",
  "Expense",
];

export function AddLedgerEntryForm() {
  const [state, formAction, pending] = useActionState(
    createLedgerEntryAction,
    initial
  );

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) {
      toast.success(state.success);
      scheduleAppDataRefresh();
    }
  }, [state]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="partyName">விவரங்கள் / Party</Label>
        <Input
          id="partyName"
          name="partyName"
          required
          placeholder="Name or description"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="entryDate">தேதி</Label>
          <Input
            id="entryDate"
            name="entryDate"
            type="date"
            defaultValue={today}
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="account">Account</Label>
          <select
            id="account"
            name="account"
            className="h-11 min-h-11 w-full rounded-2xl border border-input bg-cream/50 px-4 text-sm"
            defaultValue="CASH_BOOK"
          >
            <option value="CASH_BOOK">Cashbook</option>
            <option value="BANK">Bank</option>
          </select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="direction">வரவு / பற்று</Label>
          <select
            id="direction"
            name="direction"
            className="h-11 min-h-11 w-full rounded-2xl border border-input bg-cream/50 px-4 text-sm"
            defaultValue="INCOME"
          >
            <option value="INCOME">வரவு (Income)</option>
            <option value="EXPENSE">பற்று (Expense)</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="amount">தொகை (₹)</Label>
          <Input
            id="amount"
            name="amount"
            required
            inputMode="decimal"
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="categoryName">Category</Label>
        <Input
          id="categoryName"
          name="categoryName"
          list="ledger-cats"
          placeholder="e.g. Home Rent"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
        <datalist id="ledger-cats">
          {SUGGESTED_CATEGORIES.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>
      <div className="space-y-2">
        <Label htmlFor="remark">Remark</Label>
        <Input
          id="remark"
          name="remark"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <Button
        type="submit"
        variant="yellow"
        size="pill"
        className="min-h-11 w-full"
        disabled={pending}
      >
        {pending ? "Saving…" : "Save entry"}
      </Button>
    </form>
  );
}