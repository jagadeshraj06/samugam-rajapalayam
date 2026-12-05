import Link from "next/link";
import { BrandLockup, BrandMark } from "@/components/layout/brand";
import { PillNav } from "@/components/layout/pill-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { buttonVariants } from "@/components/ui/button";
import type { SessionUser } from "@/lib/auth-shared";
import { cn } from "@/lib/utils";

export function AppHeader({ user }: { user: SessionUser }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-cream/95 backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 md:flex-wrap md:gap-x-3 md:gap-y-3 md:py-3 lg:px-6">
        <div className="min-w-0 shrink md:max-w-xs">
          <Link
            href="/"
            className="flex items-center gap-2.5 md:hidden"
            aria-label="Home"
          >
            <BrandMark className="size-9 rounded-lg" />
            <div className="min-w-0 leading-tight">
              <p className="font-tamil truncate text-sm font-semibold text-foreground">
                24 மனை சமூகம்
              </p>
              <p className="text-[11px] text-muted-foreground">Rajapalayam</p>
            </div>
          </Link>
          <div className="hidden md:block">
            <BrandLockup />
          </div>
        </div>

        <div className="hidden flex-1 justify-center md:flex">
          <PillNav />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/members?new=1"
            className={cn(
              buttonVariants({ variant: "yellow", size: "pill" }),
              "hidden min-h-10 sm:inline-flex"
            )}
          >
            + Add member
          </Link>
          <UserMenu user={user} />
        </div>
      </div>
    </header>
  );
}