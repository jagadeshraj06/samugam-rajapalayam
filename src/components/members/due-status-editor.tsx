"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import {
  setDueStatusAction,
  type SetDueStatusTarget,
} from "@/lib/actions/dues";
import { scheduleAppDataRefresh } from "@/lib/app-data/client-store";
import {
  statusLabel,
  statusTone,
  type DueStatus,
} from "@/lib/dues-status";
import { cn } from "@/lib/utils";

const TARGETS: SetDueStatusTarget[] = ["PENDING", "PAID", "WAIVED"];

function statusSelectClass(status: DueStatus) {
  const tone = statusTone(status);
  return cn(
    "h-8 max-w-[7.5rem] cursor-pointer appearance-none rounded-full border-0 py-1 pr-7 pl-3 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-maroon/25",
    "bg-size-[12px] bg-position-[right_0.65rem_center] bg-no-repeat",
    "bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%2212%22%20height%3D%2212%22%20fill%3D%22none%22%20stroke%3D%22%236b6b6b%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22m3%205%204%204%204-4%22/%3E%3C/svg%3E')]",
    tone === "green" && "bg-brand-green/10 text-brand-green",
    tone === "yellow" && "bg-brand-yellow/45 text-brand-yellow-foreground",
    tone === "red" && "bg-maroon/15 text-maroon",
    tone === "muted" && "bg-cream text-muted-foreground"
  );
}

export function DueStatusEditor({
  dueId,
  status,
  disabled,
  className,
}: {
  dueId: string | null | undefined;
  status: DueStatus | null | undefined;
  disabled?: boolean;
  className?: string;
}) {
  const [pending, start] = useTransition();

  if (!dueId || !status) {
    return (
      <span className="rounded-full bg-cream px-2.5 py-1 text-xs text-muted-foreground">
        No due
      </span>
    );
  }

  if (disabled) {
    return (
      <span className={cn(statusSelectClass(status), "opacity-90", className)}>
        {statusLabel(status)}
      </span>
    );
  }

  const applyTarget = (target: SetDueStatusTarget) => {
    start(async () => {
      const result = await setDueStatusAction({ dueId, target });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      if (result.success) {
        toast.success(result.success);
        scheduleAppDataRefresh();
      }
    });
  };

  return (
    <select
      aria-label="Tax status"
      disabled={pending}
      className={cn(statusSelectClass(status), pending && "opacity-70", className)}
      value={TARGETS.includes(status as SetDueStatusTarget) ? status : status}
      onChange={(e) => {
        const next = e.target.value as SetDueStatusTarget | DueStatus;
        if (next === status) return;
        if (!TARGETS.includes(next as SetDueStatusTarget)) return;
        applyTarget(next as SetDueStatusTarget);
      }}
    >
      {status === "PARTIAL" || status === "OVERDUE" ? (
        <option value={status}>{statusLabel(status)}</option>
      ) : null}
      {TARGETS.map((t) => (
        <option key={t} value={t}>
          {statusLabel(t)}
        </option>
      ))}
    </select>
  );
}