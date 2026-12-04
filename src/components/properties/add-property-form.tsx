"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import {
  createPropertyAction,
  type PropertyFormState,
} from "@/lib/actions/properties";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: PropertyFormState = {};

export function AddPropertyForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    createPropertyAction,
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
        <Label htmlFor="prop-name">Property name</Label>
        <Input
          id="prop-name"
          name="name"
          required
          placeholder="e.g. Chavadi shop 1"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="prop-type">Type</Label>
        <select
          id="prop-type"
          name="type"
          defaultValue="SHOP"
          className="h-11 min-h-11 w-full rounded-2xl border border-input bg-cream/50 px-4 text-sm"
        >
          <option value="HOUSE">House</option>
          <option value="SHOP">Shop</option>
          <option value="MEDICAL_SHOP">Medical shop</option>
          <option value="CHAVADI">Chavadi</option>
          <option value="OTHER">Other</option>
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="tenantName">Tenant name</Label>
        <Input
          id="tenantName"
          name="tenantName"
          required
          placeholder="Who pays rent"
          className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="startDate">Lease start</Label>
          <Input
            id="startDate"
            name="startDate"
            type="date"
            required
            defaultValue={today}
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="monthlyRent">Monthly rent (₹)</Label>
          <Input
            id="monthlyRent"
            name="monthlyRent"
            required
            inputMode="decimal"
            placeholder="0"
            className="h-11 min-h-11 rounded-2xl bg-cream/50 px-4"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="address">Address</Label>
        <Input
          id="address"
          name="address"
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
        {pending ? "Saving…" : "Add property"}
      </Button>
    </form>
  );
}
