import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Standard page wrapper — readable text on cream app background. */
export function PageShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full min-w-0 text-foreground", className)}>
      {children}
    </div>
  );
}