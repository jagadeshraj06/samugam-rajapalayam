"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MemberStatusBadge } from "@/components/members/member-status-badge";
import { MemberProfileView } from "@/components/members/member-profile-view";
import { useMemberProfile } from "@/components/app-data/use-member-profile";
import { useAppData } from "@/components/app-data/use-app-data";
import { LoadingBlock } from "@/components/shared/loading-block";
import { buttonVariants } from "@/components/ui/button";
import { taxCategoryLabel } from "@/lib/labels";
import { formatPaiseINR } from "@/lib/money-paise";
import { cn } from "@/lib/utils";

export function MemberProfileClient({ memberId }: { memberId: string }) {
  const { dashboard } = useAppData();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") ?? undefined;

  const { profile, loading, notFound: missing } = useMemberProfile(memberId);
  if (loading) return <LoadingBlock />;
  if (missing || !profile) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        Member not found.
      </p>
    );
  }

  const m = profile.member;
  const isActive = m.status === "ACTIVE";
  const hasOpenDue =
    isActive &&
    profile.openDue != null &&
    BigInt(profile.openDue.outstandingPaise) > 0n;

  const metaLine = [
    m.displayId,
    m.taxCategory ? taxCategoryLabel(m.taxCategory) : null,
    m.phone,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div>
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {m.name}
            </h1>
            <MemberStatusBadge status={m.status} />
          </div>
          {metaLine ? (
            <p className="mt-1.5 text-sm text-muted-foreground">{metaLine}</p>
          ) : null}
          {m.remark ? (
            <p className="mt-1 text-sm text-foreground/80">{m.remark}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {hasOpenDue ? (
            <Link
              href={`/members/${memberId}?tab=pay`}
              className={cn(
                buttonVariants({ variant: "yellow", size: "pill" }),
                "min-h-11"
              )}
            >
              Collect{" "}
              {formatPaiseINR(profile.openDue!.outstandingPaise, {
                decimals: 0,
              })}
            </Link>
          ) : null}
          <Link
            href="/members"
            className={cn(
              buttonVariants({ variant: "outline", size: "pill" }),
              "min-h-11"
            )}
          >
            All members
          </Link>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <section className="bento bg-brand-green p-4 text-white shadow-md ring-1 ring-brand-green/20 sm:p-5">
          <p className="text-xs font-medium tracking-wide uppercase opacity-90">
            Total paid
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
            {formatPaiseINR(profile.totals.totalPaidPaise, { decimals: 0 })}
          </p>
        </section>
        <section
          className={cn(
            "bento p-4 shadow-sm ring-1 ring-border/35 sm:p-5",
            hasOpenDue
              ? "bg-brand-yellow text-brand-yellow-foreground ring-brand-yellow/30"
              : "bg-card"
          )}
        >
          <p
            className={cn(
              "text-xs font-medium tracking-wide uppercase",
              !hasOpenDue && "text-muted-foreground"
            )}
          >
            Outstanding
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
            {formatPaiseINR(profile.totals.totalOutstandingPaise, {
              decimals: 0,
            })}
          </p>
        </section>
        <section className="bento bg-card p-4 shadow-sm ring-1 ring-border/35 sm:p-5">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Advance credit
          </p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
            {formatPaiseINR(profile.totals.advancePaise, { decimals: 0 })}
          </p>
        </section>
      </div>

      <MemberProfileView
        profile={profile}
        initialTab={tab}
        deathContributionRupees={dashboard.deathContributionRupees}
      />
    </div>
  );
}