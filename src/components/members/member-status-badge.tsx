import { memberStatusLabel } from "@/lib/labels";
import { memberStatusTone } from "@/lib/dues-status";
import { cn } from "@/lib/utils";

export function MemberStatusBadge({ status }: { status: string }) {
  const tone = memberStatusTone(status);
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-1 text-xs font-medium",
        tone === "green" && "bg-brand-green/10 text-brand-green",
        tone === "yellow" && "bg-brand-yellow/50 text-brand-yellow-foreground",
        tone === "red" && "bg-maroon/15 text-maroon",
        tone === "muted" && "bg-cream text-muted-foreground"
      )}
    >
      {memberStatusLabel(status)}
    </span>
  );
}