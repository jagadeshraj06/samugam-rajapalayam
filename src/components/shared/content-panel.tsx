import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** White card with optional titled header — use for tables and side panels. */
export function ContentPanel({
  title,
  description,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section
      className={cn(
        "bento overflow-hidden ring-1 ring-border/35 shadow-sm",
        className
      )}
    >
      {title || description ? (
        <div className="border-b border-border/50 bg-cream/50 px-5 py-4 sm:px-6">
          {title ? (
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              {title}
            </h2>
          ) : null}
          {description ? (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          ) : null}
        </div>
      ) : null}
      <div className={cn(bodyClassName)}>{children}</div>
    </section>
  );
}