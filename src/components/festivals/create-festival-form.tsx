"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import {
  createFestivalEventAction,
  type FestivalFormState,
} from "@/lib/actions/festivals";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: FestivalFormState = {};

export function CreateFestivalForm({
  defaultFy,
}: {
  defaultFy: string;
}) {
  const [state, formAction, pending] = useActionState(
    createFestivalEventAction,
    initial
  );

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      scheduleAppDataRefresh();
    }
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="fest-name">Festival / event name</Label>
        <Input
          id="fest-name"
          name="name"
          required
          placeholder="e.g. Pongal 2026"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="fest-fy">Financial year</Label>
          <Input
            id="fest-fy"
            name="financialYear"
            defaultValue={defaultFy}
            placeholder="2026-27"
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="fest-budget">Budget (optional)</Label>
          <Input
            id="fest-budget"
            name="budget"
            inputMode="decimal"
            placeholder="₹0"
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="fest-note">Note</Label>
        <Input
          id="fest-note"
          name="note"
          placeholder="Optional note"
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
        {pending ? "Saving…" : "Create festival account"}
      </Button>
    </form>
  );
}
