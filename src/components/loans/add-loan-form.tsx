"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import {
  createLoanAction,
  type LoanFormState,
} from "@/lib/actions/loans";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: LoanFormState = {};

export function AddLoanForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    createLoanAction,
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

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="borrowerName">Borrower name</Label>
        <Input
          id="borrowerName"
          name="borrowerName"
          required
          placeholder="Full name"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="principal">அசல் Principal (₹)</Label>
          <Input
            id="principal"
            name="principal"
            inputMode="decimal"
            placeholder="0 if interest-only"
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="interestAccrued">வட்டி accrued (₹)</Label>
          <Input
            id="interestAccrued"
            name="interestAccrued"
            inputMode="decimal"
            placeholder="From your வட்டி sheet"
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="startDate">Start date</Label>
          <Input
            id="startDate"
            name="startDate"
            type="date"
            required
            defaultValue={today}
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="loan-remark">Remark</Label>
        <Input
          id="loan-remark"
          name="remark"
          placeholder="Optional"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <Button
        type="submit"
        variant="yellow"
        size="pill"
        disabled={pending}
        className="min-h-11 w-full"
      >
        {pending ? "Saving…" : "Add loan"}
      </Button>
    </form>
  );
}
