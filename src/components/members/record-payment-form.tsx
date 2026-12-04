"use client";

import { useActionState, useEffect, useId, useMemo } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  recordPaymentAction,
  type PaymentFormState,
} from "@/lib/actions/payments";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import { cn } from "@/lib/utils";

const initial: PaymentFormState = {};

export function RecordPaymentForm({
  memberId,
  defaultAmountRupees,
  dueId,
}: {
  memberId: string;
  defaultAmountRupees: string;
  dueId?: string;
}) {
  const [state, formAction, pending] = useActionState(
    recordPaymentAction,
    initial
  );
  const idem = useId();
  const idempotencyKey = useMemo(
    () => `pay-${memberId}-${idem}-${Date.now()}`,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- new key per mount
    [memberId, idem]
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
      <input type="hidden" name="memberId" value={memberId} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      {dueId ? <input type="hidden" name="dueId" value={dueId} /> : null}

      <div className="space-y-2">
        <Label htmlFor="amount">Amount (₹)</Label>
        <Input
          id="amount"
          name="amount"
          required
          defaultValue={defaultAmountRupees}
          inputMode="decimal"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="paidOn">Paid on</Label>
        <Input
          id="paidOn"
          name="paidOn"
          type="date"
          required
          defaultValue={today}
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="mode">Mode</Label>
        <select
          id="mode"
          name="mode"
          defaultValue="CASH"
          className="h-11 min-h-11 w-full rounded-2xl border border-input bg-cream/50 px-4 text-sm"
        >
          <option value="CASH">Cash</option>
          <option value="UPI">UPI</option>
          <option value="BANK">Bank</option>
          <option value="CHEQUE">Cheque</option>
          <option value="OTHER">Other</option>
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="remark">Remark</Label>
        <Input
          id="remark"
          name="remark"
          placeholder="Optional"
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
        {pending ? "Saving…" : "Save payment"}
      </Button>

      {state.receiptId ? (
        <div className="rounded-2xl bg-brand-green/10 p-4 text-sm text-brand-green">
          <p className="font-semibold">{state.success}</p>
          <Link
            href={`/receipts/${state.receiptId}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "pill" }),
              "mt-3 inline-flex min-h-11"
            )}
          >
            Print receipt {state.receiptNumber}
          </Link>
        </div>
      ) : null}
    </form>
  );
}
