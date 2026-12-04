import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type TabItem = { id: string; label: string; accent?: "collect" };

export function ProfileTabBar({
  tabs,
  activeId,
  onSelect,
  stats,
}: {
  tabs: TabItem[];
  activeId: string;
  onSelect: (id: string) => void;
  stats: { label: string; value: number }[];
}) {
  return (
    <div className="mt-5 space-y-4">
      <nav
        className="rounded-2xl bg-secondary/90 p-1.5 shadow-inner sm:rounded-full"
        role="tablist"
        aria-label="Member sections"
      >
        <div className="flex gap-1 overflow-x-auto sm:justify-center">
          {tabs.map((t) => {
            const selected = activeId === t.id;
            const collect = t.accent === "collect";
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onSelect(t.id)}
                className={cn(
                  "min-h-11 flex-1 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition-all outline-none sm:flex-none sm:rounded-full sm:px-5",
                  "focus-visible:ring-2 focus-visible:ring-maroon/20",
                  selected &&
                    !collect &&
                    "bg-white text-foreground shadow-sm ring-1 ring-border/40 focus-visible:ring-border/50",
                  selected &&
                    collect &&
                    "bg-brand-yellow text-brand-yellow-foreground shadow-sm ring-1 ring-brand-yellow/50 focus-visible:ring-brand-yellow/60",
                  !selected &&
                    "text-muted-foreground hover:bg-white/50 hover:text-foreground focus-visible:ring-offset-0"
                )}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 sm:gap-3">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl bg-card px-3 py-2.5 text-center shadow-sm ring-1 ring-border/35 sm:px-4 sm:py-3"
          >
            <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase sm:text-[11px]">
              {s.label}
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums tracking-tight sm:text-xl">
              {s.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfilePanel({
  title,
  description,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("bento overflow-hidden ring-1 ring-border/30", className)}>
      <div className="border-b border-border/40 bg-gradient-to-b from-cream/50 to-transparent px-5 py-4 sm:px-6">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      <div className={cn(bodyClassName)}>{children}</div>
    </section>
  );
}

export const profileTh =
  "px-5 py-3.5 text-left text-[11px] font-semibold tracking-wider text-muted-foreground uppercase first:sm:rounded-tl-none";

export const profileTd = "px-5 py-4 align-middle text-sm";

export function ProfileTable({
  children,
  minWidth = "640px",
}: {
  children: ReactNode;
  minWidth?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table
        className="w-full text-left"
        style={{ minWidth }}
      >
        {children}
      </table>
    </div>
  );
}

export function ProfileTableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-border/50 bg-cream/35">
      {children}
    </thead>
  );
}

export function ProfileTableBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-border/40">{children}</tbody>;
}

export function ProfileTableRow({
  children,
  muted,
}: {
  children: ReactNode;
  muted?: boolean;
}) {
  return (
    <tr
      className={cn(
        "transition-colors hover:bg-cream/45",
        muted && "bg-cream/30 opacity-75"
      )}
    >
      {children}
    </tr>
  );
}

export function ProfileEmpty({ children }: { children: ReactNode }) {
  return (
    <p className="px-5 py-12 text-center text-sm text-muted-foreground sm:px-6">
      {children}
    </p>
  );
}