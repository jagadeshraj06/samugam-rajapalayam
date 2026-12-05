"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  DESKTOP_MORE_GROUPS,
  PRIMARY_NAV,
  isMoreSectionActive,
  isNavActive,
} from "@/components/layout/nav-config";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const PRIMARY_DESKTOP = PRIMARY_NAV;

export function PillNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const moreActive = isMoreSectionActive(pathname);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <nav
      aria-label="Main"
      className="pill-nav relative z-50 hidden items-center gap-0.5 px-1.5 py-1.5 md:flex"
    >
      {PRIMARY_DESKTOP.map((item) => {
        const active = isNavActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-cream hover:text-foreground"
            )}
          >
            {item.label}
          </Link>
        );
      })}

      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors outline-none",
            "focus-visible:ring-2 focus-visible:ring-maroon/30",
            moreActive || open
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-cream hover:text-foreground"
          )}
        >
          More
          <ChevronDown
            className={cn(
              "size-3.5 opacity-80 transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          side="bottom"
          sideOffset={10}
          alignOffset={0}
          className={cn(
            "z-[100] w-72 min-w-72 rounded-2xl border border-border/80 bg-white p-2",
            "shadow-[0_12px_40px_-12px_rgba(20,20,20,0.28)] ring-0",
            "origin-top-right"
          )}
        >
          {DESKTOP_MORE_GROUPS.map((group, gi) => (
            <div key={group.label}>
              {gi > 0 ? (
                <DropdownMenuSeparator className="mx-2 my-2 bg-border/80" />
              ) : null}
              <DropdownMenuGroup>
                <DropdownMenuLabel className="px-3 pb-1 pt-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  {group.label}
                </DropdownMenuLabel>
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavActive(pathname, item.href);
                    return (
                      <DropdownMenuItem
                        key={item.href}
                        className={cn(
                          "cursor-pointer gap-3 rounded-xl px-3 py-2.5",
                          "data-highlighted:bg-cream data-highlighted:text-foreground",
                          "focus:bg-cream focus:text-foreground",
                          active && "bg-brand-yellow/40 text-foreground"
                        )}
                        onClick={() => {
                          setOpen(false);
                          router.push(item.href);
                        }}
                      >
                        <span
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-xl",
                            active
                              ? "bg-brand-yellow text-brand-yellow-foreground"
                              : "bg-cream text-maroon"
                          )}
                        >
                          <Icon className="size-4" strokeWidth={2} />
                        </span>
                        <span className="min-w-0 flex-1 text-left">
                          <span className="block text-sm font-semibold leading-tight">
                            {item.label}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {item.hint}
                          </span>
                        </span>
                      </DropdownMenuItem>
                    );
                  })}
                </div>
              </DropdownMenuGroup>
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}

/** @deprecated Use MobileTabBar — kept so imports do not break */
export function MobileNav() {
  return null;
}
