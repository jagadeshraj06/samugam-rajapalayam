"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { runBackupAction } from "@/lib/actions/settings";
import { Button } from "@/components/ui/button";

export function BackupButton() {
  const [pending, start] = useTransition();

  return (
    <Button
      type="button"
      variant="yellow"
      size="pill"
      className="w-full"
      disabled={pending}
      onClick={() => {
        start(async () => {
          const result = await runBackupAction();
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success("Backup date recorded.");
        });
      }}
    >
      {pending ? "Saving…" : "Record backup date"}
    </Button>
  );
}
