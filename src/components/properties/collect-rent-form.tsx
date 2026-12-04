"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import {
  collectRentAction,
  type PropertyFormState,
} from "@/lib/actions/properties";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: PropertyFormState = {};

export function CollectRentForm({
  leaseId,
  defaultAmount,
}: {
  leaseId: string;
  defaultAmount?: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    collectRentAction,
    initial
  );

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      scheduleAppDataRefresh();
      formRef.current?.reset();
    }
    if (state.error) toast.error(state.error);
  }, [state]);

  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <input type="hidden" name="leaseId" value={leaseId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor={`rent-month-${leaseId}`}>Rent month</Label>
          <Input
            id={`rent-month-${leaseId}`}
            name="rentMonth"
            type="month"
            required
            defaultValue={month}
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`paid-on-${leaseId}`}>Paid on</Label>
          <Input
            id={`paid-on-${leaseId}`}
            name="paidOn"
            type="date"
            required
            defaultValue={today}
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`amount-${leaseId}`}>Amount (₹)</Label>
          <Input
            id={`amount-${leaseId}`}
            name="amount"
            required
            inputMode="decimal"
            defaultValue={defaultAmount}
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[8rem] flex-1 space-y-1.5">
          <Label htmlFor={`mode-${leaseId}`}>Mode</Label>
          <select
            id={`mode-${leaseId}`}
            name="mode"
            defaultValue="CASH"
            className="h-11 min-h-11 w-full rounded-2xl border border-input bg-cream/50 px-4 text-sm"
          >
            <option value="CASH">Cash</option>
            <option value="UPI">UPI</option>
            <option value="BANK">Bank</option>
            <option value="CHEQUE">Cheque</option>
          </select>
        </div>
        <Button
          type="submit"
          variant="yellow"
          size="pill"
          disabled={pending}
          className="min-h-11"
        >
          {pending ? "Saving…" : "Collect rent"}
        </Button>
      </div>
    </form>
  );
}
