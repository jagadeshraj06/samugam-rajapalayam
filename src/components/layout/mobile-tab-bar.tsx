"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, UserPlus } from "lucide-react";
import { useState } from "react";
import {
  MOBILE_MORE_GROUPS,
  MOBILE_TAB_NAV,
  isMoreSectionActive,
  isNavActive,
} from "@/components/layout/nav-config";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreActive = isMoreSectionActive(pathname);

  return (
    <>
      <Link
        href="/members?new=1"
        className={cn(
          "fixed right-4 z-[60] flex size-14 items-center justify-center rounded-full",
          "bg-brand-yellow text-brand-yellow-foreground shadow-lg shadow-black/15",
          "transition-transform active:scale-95 md:hidden",
          "bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))]"
        )}
        aria-label="Add member"
      >
        <UserPlus className="size-6" strokeWidth={2.25} />
      </Link>

      <nav
        aria-label="App navigation"
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 border-t border-border/70 bg-white/95 backdrop-blur-lg md:hidden",
          "pb-[env(safe-area-inset-bottom,0px)] print:hidden"
        )}
      >
        <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1 pt-1">
          {MOBILE_TAB_NAV.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(pathname, item.href);
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  className={cn(
                    "mx-0.5 flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5",
                    "transition-colors active:bg-cream",
                    active ? "text-maroon" : "text-muted-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-9 place-items-center rounded-xl transition-colors",
                      active && "bg-brand-yellow/50"
                    )}
                  >
                    <Icon
                      className="size-5"
                      strokeWidth={active ? 2.5 : 2}
                    />
                  </span>
                  <span
                    className={cn(
                      "max-w-full truncate text-[10px] font-semibold leading-none",
                      active && "text-maroon"
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
          <li className="flex-1">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className={cn(
                "mx-0.5 flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5",
                "transition-colors active:bg-cream",
                moreActive || moreOpen
                  ? "text-maroon"
                  : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "grid size-9 place-items-center rounded-xl",
                  (moreActive || moreOpen) && "bg-brand-yellow/50"
                )}
              >
                <Menu className="size-5" strokeWidth={2} />
              </span>
              <span className="text-[10px] font-semibold leading-none">More</span>
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[min(85dvh,640px)] rounded-t-3xl border-t border-border/80 px-0 pb-[env(safe-area-inset-bottom,0px)]"
        >
          <SheetHeader className="border-b border-border/50 px-5 pb-3 text-left">
            <SheetTitle className="text-lg">More</SheetTitle>
          </SheetHeader>
          <div className="overflow-y-auto overscroll-contain px-3 py-3">
            {MOBILE_MORE_GROUPS.map((group) => (
              <div key={group.label} className="mb-4 last:mb-2">
                <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  {group.label}
                </p>
                <ul className="grid gap-1 sm:grid-cols-2">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavActive(pathname, item.href);
                    return (
                      <li key={item.href}>
                        <button
                          type="button"
                          onClick={() => {
                            setMoreOpen(false);
                            router.push(item.href);
                          }}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-colors",
                            "active:bg-cream",
                            active && "bg-brand-yellow/35"
                          )}
                        >
                          <span
                            className={cn(
                              "grid size-10 shrink-0 place-items-center rounded-xl",
                              active
                                ? "bg-brand-yellow text-brand-yellow-foreground"
                                : "bg-cream text-maroon"
                            )}
                          >
                            <Icon className="size-[18px]" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold">
                              {item.label}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {item.hint}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}