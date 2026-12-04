"use client";

import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  markMemberDeceasedAction,
  type MarkDeceasedFormState,
} from "@/lib/actions/members";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deathFundRupeesDisplay, formatINRCompact } from "@/lib/money";

const initial: MarkDeceasedFormState = {};

export function MarkDeceasedForm({
  memberId,
  memberName,
  deathContributionRupees,
  embedded,
}: {
  memberId: string;
  memberName: string;
  deathContributionRupees: number;
  /** When true, omit outer card chrome (used inside a disclosure). */
  embedded?: boolean;
}) {
  const fundRupees = deathFundRupeesDisplay(deathContributionRupees);
  const fundLabel = formatINRCompact(fundRupees);

  const [state, formAction, pending] = useActionState(
    markMemberDeceasedAction,
    initial
  );
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (state.error) toast.error(state.error);
    if (state.success) {
      toast.success(state.success);
      scheduleAppDataRefresh();
    }
  }, [state]);

  return (
    <form
      action={formAction}
      className={
        embedded
          ? "space-y-4 pt-1"
          : "rounded-2xl border border-border/70 bg-cream/30 p-4 sm:p-5"
      }
    >
      {!embedded ? (
        <h3 className="text-sm font-semibold text-maroon">
          Record passing (மரணம்)
        </h3>
      ) : null}
      <p className="text-sm leading-relaxed text-muted-foreground">
        Marks <span className="font-medium text-foreground">{memberName}</span> as{" "}
        <strong>Deceased</strong>. Each other active member&apos;s balance for
        this year increases by <strong>{fundLabel}</strong> (death fund — set in
        Settings).
      </p>
      <input type="hidden" name="memberId" value={memberId} />
      <div className="space-y-2">
        <Label htmlFor="deceased-note">Private note (optional)</Label>
        <Input
          id="deceased-note"
          name="note"
          placeholder="e.g. date for office records"
          className="h-11 min-h-11 rounded-2xl bg-white/80 px-4"
        />
      </div>
      <label className="flex items-start gap-2.5 text-sm leading-snug">
        <input
          type="checkbox"
          checked={confirm}
          onChange={(e) => setConfirm(e.target.checked)}
          className="mt-0.5 size-4 shrink-0"
        />
        <span>
          I confirm this record is correct. Reversing it needs admin help.
        </span>
      </label>
      <input type="hidden" name="confirm" value={confirm ? "yes" : ""} />
      <Button
        type="submit"
        variant="outline"
        size="pill"
        className="min-h-11 w-full border-maroon/40 text-maroon hover:bg-maroon/5 sm:w-auto"
        disabled={pending || !confirm}
      >
        {pending ? "Saving…" : "Record as deceased"}
      </Button>
    </form>
  );
}