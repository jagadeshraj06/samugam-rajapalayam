import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Scrollable bento wrapper + consistent table padding for desktop tables. */
export function DataTableShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("bento overflow-hidden", className)}>
      <div className="table-scroll">{children}</div>
    </section>
  );
}