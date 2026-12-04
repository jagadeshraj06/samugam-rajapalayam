"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import {
  setOpeningBalanceAction,
  type OpeningBalanceFormState,
} from "@/lib/actions/members";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { paiseToRupeeDecimal } from "@/lib/money-paise";

const initial: OpeningBalanceFormState = {};

export function OpeningBalanceForm({
  memberId,
  currentAmountPaise,
  note,
}: {
  memberId: string;
  currentAmountPaise: string | null;
  note: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    setOpeningBalanceAction,
    initial
  );

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) {
      toast.success(state.success);
      scheduleAppDataRefresh();
    }
  }, [state]);

  const defaultRupees =
    currentAmountPaise != null && currentAmountPaise !== "0"
      ? paiseToRupeeDecimal(BigInt(currentAmountPaise))
          .toFixed(2)
          .replace(/\.00$/, "")
      : "";

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="memberId" value={memberId} />
      <div className="space-y-2">
        <Label htmlFor="opening-amount">Opening balance (₹)</Label>
        <Input
          id="opening-amount"
          name="amount"
          inputMode="decimal"
          placeholder="0 — prior outstanding before this app"
          defaultValue={defaultRupees}
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          required
        />
        <p className="text-xs text-muted-foreground">
          Legacy dues from old registers. Collected before current-year tax. Use 0
          to clear if nothing was collected yet.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="opening-note">Note (optional)</Label>
        <Input
          id="opening-note"
          name="note"
          defaultValue={note ?? ""}
          placeholder="e.g. 2022–23 pending"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <Button
        type="submit"
        variant="outline"
        size="pill"
        className="min-h-11"
        disabled={pending}
      >
        {pending ? "Saving…" : "Save opening balance"}
      </Button>
    </form>
  );
}