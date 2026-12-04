"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "paid", label: "Tax paid" },
  { id: "pending", label: "Tax pending" },
] as const;

export function MemberFilters({
  currentFilter,
}: {
  currentFilter: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, start] = useTransition();

  function setFilter(id: string) {
    const next = new URLSearchParams(params.toString());
    if (id === "all") next.delete("tax");
    else next.set("tax", id);
    start(() => router.push(`/members?${next.toString()}`));
  }

  function onSearch(value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set("q", value);
    else next.delete("q");
    start(() => router.push(`/members?${next.toString()}`));
  }

  return (
    <div className="space-y-3">
      <Input
        defaultValue={params.get("q") ?? ""}
        placeholder="Search by name, phone or MEM-ID"
        className="h-11 min-h-11 rounded-full border-input bg-cream/40 px-4"
        onChange={(e) => {
          const v = e.target.value;
          window.clearTimeout((window as unknown as { __mq?: number }).__mq);
          (window as unknown as { __mq?: number }).__mq = window.setTimeout(
            () => onSearch(v),
            300
          );
        }}
        aria-busy={pending}
      />
      <div className="flex gap-1.5 overflow-x-auto pb-0.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
              currentFilter === f.id
                ? "bg-primary text-primary-foreground"
                : "bg-cream text-muted-foreground hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
