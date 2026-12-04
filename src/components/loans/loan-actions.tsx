"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import {
  postLoanInterestAction,
  recordLoanRepaymentAction,
  type LoanFormState,
} from "@/lib/actions/loans";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: LoanFormState = {};

export function PostInterestButton({ loanId }: { loanId: string }) {
  const [state, action, pending] = useActionState(postLoanInterestAction, initial);
  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) {
      toast.success(state.success);
      scheduleAppDataRefresh();
    }
  }, [state]);

  return (
    <form action={action}>
      <input type="hidden" name="loanId" value={loanId} />
      <Button
        type="submit"
        variant="outline"
        size="sm"
        className="min-h-10 rounded-full px-3"
        disabled={pending}
      >
        {pending ? "…" : "Post interest"}
      </Button>
    </form>
  );
}

export function LoanRepaymentMiniForm({ loanId }: { loanId: string }) {
  const [state, action, pending] = useActionState(recordLoanRepaymentAction, initial);
  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) {
      toast.success(state.success);
      scheduleAppDataRefresh();
    }
  }, [state]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={action} className="mt-2 flex flex-wrap items-end gap-2">
      <input type="hidden" name="loanId" value={loanId} />
      <label className="sr-only" htmlFor={`amt-${loanId}`}>
        Amount
      </label>
      <Input
        id={`amt-${loanId}`}
        name="amount"
        placeholder="₹"
        className="h-10 w-24 rounded-full px-3 text-sm"
        required
      />
      <select
        name="target"
        className="h-10 rounded-full border border-input bg-cream/50 px-2 text-xs"
        defaultValue="INTEREST"
      >
        <option value="INTEREST">Interest</option>
        <option value="PRINCIPAL">Principal</option>
      </select>
      <Input
        name="paidOn"
        type="date"
        defaultValue={today}
        className="h-10 w-[8.5rem] rounded-full px-2 text-sm"
      />
      <Button
        type="submit"
        variant="yellow"
        size="sm"
        className="min-h-10 rounded-full px-3"
        disabled={pending}
      >
        Repay
      </Button>
    </form>
  );
}