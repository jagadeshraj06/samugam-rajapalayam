"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  createMemberAction,
  type MemberFormState,
} from "@/lib/actions/members";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: MemberFormState = {};

export function AddMemberForm() {
  const [state, formAction, pending] = useActionState(
    createMemberAction,
    initial
  );
  const [category, setCategory] = useState("STANDARD");
  const [confirmDup, setConfirmDup] = useState(false);

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      scheduleAppDataRefresh();
    }
    if (state.error && !state.duplicates?.length) toast.error(state.error);
    if (state.duplicates?.length) setConfirmDup(false);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Full name</Label>
        <Input
          id="name"
          name="name"
          required
          placeholder="Name"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Phone</Label>
        <Input
          id="phone"
          name="phone"
          placeholder="Phone number"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="remark">Remark</Label>
        <Input
          id="remark"
          name="remark"
          placeholder="Place, occupation, relation"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="address">Address</Label>
        <textarea
          id="address"
          name="address"
          rows={3}
          placeholder="Street, area"
          className="w-full rounded-2xl border border-input bg-cream/50 px-4 py-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="taxCategory">Tax category (this year)</Label>
        <select
          id="taxCategory"
          name="taxCategory"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-11 min-h-11 w-full rounded-2xl border border-input bg-cream/50 px-4 text-sm"
          required
        >
          <option value="STANDARD">Standard · ₹1,300</option>
          <option value="HALF">Half · ₹650</option>
          <option value="CUSTOM">Custom amount</option>
          <option value="EXEMPT">Exempt (reason required)</option>
        </select>
      </div>

      {category === "CUSTOM" ? (
        <div className="space-y-2">
          <Label htmlFor="taxCustomAmount">Custom amount (₹)</Label>
          <Input
            id="taxCustomAmount"
            name="taxCustomAmount"
            inputMode="decimal"
            placeholder="e.g. 1000"
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
            required
          />
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="openingBalanceAmount">Opening balance (₹)</Label>
        <Input
          id="openingBalanceAmount"
          name="openingBalanceAmount"
          inputMode="decimal"
          placeholder="Optional · prior pending from old register"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
        <Input
          id="openingBalanceNote"
          name="openingBalanceNote"
          placeholder="Note (optional)"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>

      {category === "EXEMPT" ? (
        <div className="space-y-2">
          <Label htmlFor="exemptReason">Exempt reason</Label>
          <Input
            id="exemptReason"
            name="exemptReason"
            placeholder="Why is this member exempt?"
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
            required
          />
        </div>
      ) : null}

      {state.duplicates && state.duplicates.length > 0 ? (
        <div className="rounded-2xl bg-brand-yellow/40 p-4 text-sm text-brand-yellow-foreground">
          <p className="font-semibold">{state.error}</p>
          <ul className="mt-2 space-y-1">
            {state.duplicates.map((d) => (
              <li key={d.id}>
                {d.memberNo ? `${d.memberNo}. ` : ""}
                {d.name}
                {d.phone ? ` · ${d.phone}` : ""}
              </li>
            ))}
          </ul>
          <label className="mt-3 flex items-center gap-2">
            <input
              type="checkbox"
              checked={confirmDup}
              onChange={(e) => setConfirmDup(e.target.checked)}
            />
            Save as a new member anyway
          </label>
          <input
            type="hidden"
            name="confirmDuplicate"
            value={confirmDup ? "yes" : ""}
          />
        </div>
      ) : null}

      <Button
        type="submit"
        variant="yellow"
        size="pill"
        className="min-h-11 w-full"
        disabled={pending || (Boolean(state.duplicates?.length) && !confirmDup)}
      >
        {pending ? "Saving…" : "Save member"}
      </Button>
      <p className="text-xs text-muted-foreground">
        After save you open the member profile to record tax payment and print a
        receipt.
      </p>
    </form>
  );
}
