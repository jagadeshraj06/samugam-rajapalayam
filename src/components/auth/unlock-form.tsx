"use client";

import { useActionState } from "react";
import { unlockAction, type UnlockState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: UnlockState = {};

export function UnlockForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState(unlockAction, initial);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={nextPath} />

      <div className="space-y-2">
        <Label htmlFor="password">App password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          autoFocus
          placeholder="Enter password"
          className="h-11 rounded-full bg-cream/60 px-4"
          aria-invalid={Boolean(state.fieldErrors?.password)}
        />
        {state.fieldErrors?.password?.[0] ? (
          <p className="text-sm text-destructive">
            {state.fieldErrors.password[0]}
          </p>
        ) : null}
      </div>

      {state.error ? (
        <p
          className="rounded-2xl bg-maroon/10 px-4 py-3 text-sm text-maroon"
          role="alert"
        >
          {state.error}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="yellow"
        size="pill"
        className="w-full"
        disabled={pending}
      >
        {pending ? "Unlocking…" : "Unlock"}
      </Button>
    </form>
  );
}
