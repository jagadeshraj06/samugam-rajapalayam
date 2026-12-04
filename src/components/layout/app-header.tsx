import Link from "next/link";
import { BrandLockup } from "@/components/layout/brand";
import { MobileNav, PillNav } from "@/components/layout/pill-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { buttonVariants } from "@/components/ui/button";
import type { SessionUser } from "@/lib/auth-shared";
import { cn } from "@/lib/utils";

export function AppHeader({ user }: { user: SessionUser }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-cream/95 backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-3 px-4 py-3 lg:px-6">
        <div className="min-w-0 max-w-[min(100%,18rem)] shrink lg:max-w-xs">
          <BrandLockup />
        </div>

        <div className="order-3 flex w-full justify-center md:order-none md:w-auto md:flex-1">
          <PillNav />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/members?new=1"
            className={cn(
              buttonVariants({ variant: "yellow", size: "pill" }),
              "hidden sm:inline-flex"
            )}
          >
            + Add member
          </Link>
          <UserMenu user={user} />
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 pb-3 md:hidden lg:px-6">
        <MobileNav />
      </div>
    </header>
  );
}
