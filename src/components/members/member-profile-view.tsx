"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ProfileEmpty,
  ProfilePanel,
  ProfileTabBar,
  ProfileTable,
  ProfileTableBody,
  ProfileTableHead,
  ProfileTableRow,
  profileTd,
  profileTh,
} from "@/components/members/member-profile-chrome";
import { MarkDeceasedForm } from "@/components/members/mark-deceased-form";
import { OpeningBalanceForm } from "@/components/members/opening-balance-form";
import { RecordPaymentForm } from "@/components/members/record-payment-form";
import { DueStatusEditor } from "@/components/members/due-status-editor";
import { StatusBadge } from "@/components/members/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { ensureDueForMemberAction } from "@/lib/actions/members";
import { dueKindLabel, paymentModeLabel, taxCategoryLabel } from "@/lib/labels";
import type { DueStatus } from "@/lib/dues-status";
import type { SerializedMemberProfile } from "@/lib/member-profile-serialize";
import { deathFundRupeesDisplay, formatINRCompact } from "@/lib/money";
import { formatPaiseINR, paiseToRupeeDecimal } from "@/lib/money-paise";
import { cn } from "@/lib/utils";

type TabId = "overview" | "payments" | "history" | "pay";

const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Details" },
  { id: "payments", label: "Payments" },
  { id: "history", label: "Full history" },
  { id: "pay", label: "Collect" },
];

function normalizeInitialTab(tab: string | undefined): TabId {
  if (!tab) return "overview";
  if (tab === "pay" || tab === "collect") return "pay";
  if (tab === "payments" || tab === "statement") return "payments";
  if (tab === "history") return "history";
  if (tab === "details" || tab === "dues" || tab === "overview") return "overview";
  return "overview";
}

function formatInDate(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

function formatInMonth(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

function taxCategoryAmount(profile: SerializedMemberProfile): string {
  const cat = profile.member.taxCategory;
  if (cat === "STANDARD") {
    return formatPaiseINR(profile.taxStandardPaise, { decimals: 0 });
  }
  if (cat === "HALF") {
    return formatPaiseINR(profile.taxHalfPaise, { decimals: 0 });
  }
  if (cat === "CUSTOM" && profile.member.taxCustomPaise) {
    return formatPaiseINR(profile.member.taxCustomPaise, { decimals: 0 });
  }
  if (cat === "EXEMPT") return "Exempt";
  return "—";
}

export function MemberProfileView({
  profile,
  initialTab,
  deathContributionRupees = 20,
}: {
  profile: SerializedMemberProfile;
  initialTab?: string;
  deathContributionRupees?: number;
}) {
  const [activeTab, setActiveTab] = useState<TabId>(() =>
    normalizeInitialTab(initialTab)
  );

  useEffect(() => {
    setActiveTab(normalizeInitialTab(initialTab));
  }, [initialTab]);

  const m = profile.member;

  useEffect(() => {
    if (activeTab === "pay" && m.status !== "ACTIVE") {
      setActiveTab("overview");
    }
  }, [activeTab, m.status]);

  const setTab = useCallback((id: TabId) => {
    setActiveTab(id);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (id === "overview") url.searchParams.delete("tab");
      else url.searchParams.set("tab", id);
      window.history.replaceState(null, "", url.toString());
    }
  }, []);

  const openingDue = profile.dues.find(
    (d) => d.taxYear === "OPENING" && d.kind === "ARREARS"
  );
  const hasOpenDue =
    profile.openDue != null && BigInt(profile.openDue.outstandingPaise) > 0n;
  const openOutstanding = hasOpenDue
    ? paiseToRupeeDecimal(BigInt(profile.openDue!.outstandingPaise)).toFixed(2)
    : "";

  const activePayments = profile.payments.filter((p) => !p.voidedAt);
  const fundRupees = deathFundRupeesDisplay(deathContributionRupees);

  const visibleTabs = TABS.filter(
    (t) => t.id !== "pay" || m.status === "ACTIVE"
  );

  const statItems = [
    { label: "Receipts", value: profile.stats.receiptCount },
    { label: "Payments", value: profile.stats.paymentCount },
    { label: "Tax years", value: profile.stats.dueYearCount },
    { label: "Rent", value: profile.stats.rentPaymentCount },
    { label: "Loans", value: profile.stats.loanCount },
  ];

  return (
    <>
      <ProfileTabBar
        tabs={visibleTabs.map((t) => ({
          id: t.id,
          label: t.label,
          ...(t.id === "pay" ? { accent: "collect" as const } : {}),
        }))}
        activeId={activeTab}
        onSelect={(id) => setTab(id as TabId)}
        stats={statItems}
      />

      {profile.dues.length === 0 ? (
        <section className="bento mt-4 p-5 sm:p-6">
          <h2 className="text-lg font-semibold">No tax due yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Create this year’s tax due ({profile.campaign.financialYear}) so you
            can record payments.
          </p>
          <form
            action={ensureDueForMemberAction}
            className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <input type="hidden" name="id" value={m.id} />
            <div className="flex-1 space-y-2">
              <label className="text-sm font-medium" htmlFor="taxCategory">
                Tax category
              </label>
              <select
                id="taxCategory"
                name="taxCategory"
                defaultValue="STANDARD"
                className="h-11 min-h-11 w-full rounded-2xl border border-input bg-cream/50 px-4 text-sm"
              >
                <option value="STANDARD">Standard · ₹1,300</option>
                <option value="HALF">Half · ₹650</option>
                <option value="CUSTOM">Custom</option>
                <option value="EXEMPT">Exempt</option>
              </select>
            </div>
            <button
              type="submit"
              className={cn(
                buttonVariants({ variant: "yellow", size: "pill" }),
                "min-h-11"
              )}
            >
              Create due
            </button>
          </form>
        </section>
      ) : null}

      {activeTab === "overview" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] lg:items-start">
          <section className="bento p-5 ring-1 ring-border/30 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold">Register</h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {profile.campaign.name} · FY {profile.campaign.financialYear}
                </p>
              </div>
              {profile.currentYearDue ? (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-cream/90 px-3 py-2 text-sm sm:justify-end">
                  <span className="text-muted-foreground">This year</span>
                  <DueStatusEditor
                    dueId={profile.currentYearDue.id}
                    status={profile.currentYearDue.status}
                    disabled={m.status !== "ACTIVE"}
                  />
                  {BigInt(profile.currentYearDue.outstandingPaise) > 0n ? (
                    <span className="font-semibold tabular-nums">
                      {formatPaiseINR(profile.currentYearDue.outstandingPaise, {
                        decimals: 0,
                      })}{" "}
                      due
                    </span>
                  ) : (
                    <span className="text-muted-foreground tabular-nums">
                      {formatPaiseINR(profile.currentYearDue.amountPaise, {
                        decimals: 0,
                      })}{" "}
                      assessed
                    </span>
                  )}
                </div>
              ) : null}
            </div>

            <dl className="mt-5 divide-y divide-border/60 rounded-2xl border border-border/50">
              {[
                { label: "Member ID", value: m.displayId },
                { label: "Phone", value: m.phone || "—" },
                { label: "Address", value: m.address || "—" },
                {
                  label: "Tax category",
                  value: m.taxCategory
                    ? `${taxCategoryLabel(m.taxCategory)} · ${taxCategoryAmount(profile)}`
                    : "—",
                },
                ...(m.exemptReason
                  ? [{ label: "Exempt reason", value: m.exemptReason }]
                  : []),
                { label: "Member since", value: formatInDate(m.createdAt) },
                {
                  label: "WhatsApp",
                  value: m.whatsappOptIn ? "Opted in" : "Not opted in",
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="grid gap-0.5 px-4 py-3 sm:grid-cols-[9rem_1fr] sm:gap-4"
                >
                  <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    {row.label}
                  </dt>
                  <dd className="text-sm font-medium">{row.value}</dd>
                </div>
              ))}
            </dl>

            {m.status === "DECEASED" ? (
              <p className="mt-4 rounded-2xl border border-border/60 bg-cream/50 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                Recorded as deceased
                {m.deactivatedAt ? ` · ${formatInDate(m.deactivatedAt)}` : ""}
                {m.deactivateReason ? ` · ${m.deactivateReason}` : ""}
              </p>
            ) : null}

            {m.status === "ACTIVE" ? (
              <details className="group mt-5 rounded-2xl border border-border/50 bg-cream/20 open:bg-cream/40">
                <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-muted-foreground marker:content-none [&::-webkit-details-marker]:hidden">
                  <span className="text-maroon/90">Record passing (மரணம்)</span>
                  <span className="mt-0.5 block text-xs font-normal">
                    Rare action · adds {formatINRCompact(fundRupees)} death fund
                    to each active member
                  </span>
                </summary>
                <div className="border-t border-border/50 px-4 pb-4">
                  <MarkDeceasedForm
                    memberId={m.id}
                    memberName={m.name}
                    deathContributionRupees={fundRupees}
                    embedded
                  />
                </div>
              </details>
            ) : null}
          </section>

          <aside className="space-y-4">
            <section className="bento p-5 sm:p-6">
              <h2 className="text-base font-semibold">Opening balance</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Legacy amount from before this app. Collected before current-year
                tax when you take payment.
              </p>
              {openingDue ? (
                <p className="mt-3 text-sm">
                  <span className="font-semibold tabular-nums">
                    {formatPaiseINR(openingDue.amountPaise, { decimals: 0 })}
                  </span>
                  {BigInt(openingDue.outstandingPaise) > 0n ? (
                    <span className="text-muted-foreground">
                      {" "}
                      ·{" "}
                      {formatPaiseINR(openingDue.outstandingPaise, {
                        decimals: 0,
                      })}{" "}
                      left
                    </span>
                  ) : (
                    <span className="text-brand-green"> · cleared</span>
                  )}
                </p>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">Not set</p>
              )}
              <div className="mt-4">
                <OpeningBalanceForm
                  memberId={m.id}
                  currentAmountPaise={openingDue?.amountPaise ?? null}
                  note={openingDue?.note ?? null}
                />
              </div>
            </section>

            {hasOpenDue && m.status === "ACTIVE" ? (
              <section className="bento border-brand-yellow/30 bg-brand-yellow/10 p-5 sm:p-6">
                <h2 className="text-base font-semibold">Quick collect</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatPaiseINR(profile.openDue!.outstandingPaise, {
                    decimals: 0,
                  })}{" "}
                  outstanding
                </p>
                <button
                  type="button"
                  onClick={() => setTab("pay")}
                  className={cn(
                    buttonVariants({ variant: "yellow", size: "pill" }),
                    "mt-4 min-h-11 w-full"
                  )}
                >
                  Open collect form
                </button>
              </section>
            ) : null}
          </aside>

          <div className="space-y-4 lg:col-span-2">
          <ProfilePanel title="Tax dues (all years)">
            <ProfileTable minWidth="640px">
              <colgroup>
                <col className="dt-date" />
                <col className="dt-category" />
                <col className="dt-money" />
                <col className="dt-money" />
                <col className="dt-money" />
                <col className="dt-money" />
                <col className="dt-status" />
              </colgroup>
              <ProfileTableHead>
                <tr>
                  <th className={profileTh}>Year</th>
                  <th className={profileTh}>Campaign</th>
                  <th className={cn(profileTh, "text-right")}>Due</th>
                  <th className={cn(profileTh, "text-right")}>Waived</th>
                  <th className={cn(profileTh, "text-right")}>Collected</th>
                  <th className={cn(profileTh, "text-right")}>Left</th>
                  <th className={profileTh}>Status</th>
                </tr>
              </ProfileTableHead>
              <ProfileTableBody>
                {profile.dues.map((d) => (
                  <ProfileTableRow key={d.id}>
                    <td className={cn(profileTd, "font-medium")}>
                      {dueKindLabel(d.kind, d.taxYear)}
                    </td>
                    <td className={cn(profileTd, "text-muted-foreground")}>
                      {d.campaignName ?? "—"}
                    </td>
                    <td className={cn(profileTd, "text-right tabular-nums")}>
                      {formatPaiseINR(d.amountPaise, { decimals: 0 })}
                    </td>
                    <td className={cn(profileTd, "text-right tabular-nums text-muted-foreground")}>
                      {BigInt(d.waivedPaise) > 0n
                        ? formatPaiseINR(d.waivedPaise, { decimals: 0 })
                        : "—"}
                    </td>
                    <td className={cn(profileTd, "text-right tabular-nums text-brand-green")}>
                      {formatPaiseINR(d.collectedPaise, { decimals: 0 })}
                    </td>
                    <td className={cn(profileTd, "text-right font-semibold tabular-nums")}>
                      {formatPaiseINR(d.outstandingPaise, { decimals: 0 })}
                    </td>
                    <td className={profileTd}>
                      {d.kind === "TAX" ? (
                        <DueStatusEditor
                          dueId={d.id}
                          status={d.status}
                          disabled={m.status !== "ACTIVE"}
                        />
                      ) : (
                        <StatusBadge status={d.status} />
                      )}
                    </td>
                  </ProfileTableRow>
                ))}
              </ProfileTableBody>
            </ProfileTable>
          </ProfilePanel>

          {profile.rentPayments.length > 0 ? (
            <section className="bento overflow-x-auto">
              <div className="border-b border-border/70 px-4 py-3 text-sm font-semibold">
                Rent payments
              </div>
              <table className="data-table min-w-[520px]">
                <colgroup>
                  <col className="dt-party" />
                  <col className="dt-date" />
                  <col className="dt-date" />
                  <col className="dt-money" />
                </colgroup>
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Rent month</th>
                    <th>Paid on</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.rentPayments.map((rp) => (
                    <tr key={rp.id}>
                      <td>{rp.propertyName}</td>
                      <td className="muted">{formatInMonth(rp.rentMonth)}</td>
                      <td>{formatInDate(rp.paidOn)}</td>
                      <td className="text-right font-semibold tabular-nums">
                        {formatPaiseINR(rp.amountPaise, { decimals: 0 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}

          {profile.loans.length > 0 ? (
            <section className="bento p-4 sm:p-5">
              <h3 className="font-semibold">Loans</h3>
              <ul className="mt-3 space-y-3">
                {profile.loans.map((loan) => (
                  <li
                    key={loan.id}
                    className="rounded-2xl border border-border/60 px-4 py-3 text-sm"
                  >
                    <p className="font-medium">
                      {formatPaiseINR(loan.principalPaise, { decimals: 0 })}{" "}
                      principal
                      {loan.isClosed ? (
                        <span className="ml-2 text-muted-foreground">
                          (closed)
                        </span>
                      ) : (
                        <span className="ml-2 text-maroon">(open)</span>
                      )}
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      Interest accrued{" "}
                      {formatPaiseINR(loan.interestAccruedPaise, {
                        decimals: 0,
                      })}{" "}
                      · from {formatInDate(loan.startDate)}
                    </p>
                    {loan.repayments.length > 0 ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {loan.repayments.length} repayment(s) on record
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          </div>
        </div>
      ) : null}

      {activeTab === "payments" ? (
        <div className="mt-5 space-y-4">
          <ProfilePanel
            title="Tax payments & receipts"
            description={
              activePayments.length
                ? `${activePayments.length} recorded · open receipt to print`
                : "Payments appear here after you collect"
            }
          >
            {profile.payments.length === 0 ? (
              <ProfileEmpty>No payments recorded yet.</ProfileEmpty>
            ) : (
              <>
                <ul className="space-y-3 p-4 md:hidden">
                  {profile.payments.map((p) => (
                    <li
                      key={p.id}
                      className={cn(
                        "rounded-2xl border border-border/50 bg-cream/25 px-4 py-3.5",
                        p.voidedAt && "opacity-70"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-lg font-bold tabular-nums text-brand-green">
                            {formatPaiseINR(p.amountPaise, { decimals: 0 })}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {formatInDate(p.paidOn)} · {paymentModeLabel(p.mode)}
                          </p>
                        </div>
                        {p.receiptId ? (
                          <Link
                            href={`/receipts/${p.receiptId}`}
                            className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-maroon ring-1 ring-border/40"
                          >
                            {p.receiptNumber}
                          </Link>
                        ) : null}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        {p.allocations.length
                          ? p.allocations
                              .map(
                                (a) =>
                                  `${a.dueYear} · ${formatPaiseINR(a.amountPaise, { decimals: 0 })}`
                              )
                              .join(" · ")
                          : p.remark || "—"}
                        {p.voidedAt ? (
                          <span className="ml-2 font-medium text-maroon">
                            Void
                          </span>
                        ) : null}
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="hidden md:block">
                  <ProfileTable minWidth="680px">
                    <ProfileTableHead>
                      <tr>
                        <th className={profileTh}>Date</th>
                        <th className={profileTh}>Receipt</th>
                        <th className={profileTh}>Applied to</th>
                        <th className={profileTh}>Mode</th>
                        <th className={cn(profileTh, "text-right")}>Amount</th>
                      </tr>
                    </ProfileTableHead>
                    <ProfileTableBody>
                      {profile.payments.map((p) => (
                        <ProfileTableRow key={p.id} muted={!!p.voidedAt}>
                          <td className={cn(profileTd, "text-muted-foreground")}>
                            {formatInDate(p.paidOn)}
                          </td>
                          <td className={profileTd}>
                            {p.receiptId ? (
                              <Link
                                href={`/receipts/${p.receiptId}`}
                                className="inline-flex items-center rounded-full bg-cream/80 px-2.5 py-0.5 text-sm font-semibold text-maroon hover:bg-cream"
                              >
                                {p.receiptNumber}
                              </Link>
                            ) : (
                              "—"
                            )}
                            {p.voidedAt ? (
                              <span className="ml-2 text-xs font-medium text-maroon">
                                Void
                              </span>
                            ) : null}
                          </td>
                          <td className={cn(profileTd, "max-w-[14rem] text-muted-foreground")}>
                            {p.allocations.length
                              ? p.allocations
                                  .map(
                                    (a) =>
                                      `${a.dueYear} (${formatPaiseINR(a.amountPaise, { decimals: 0 })})`
                                  )
                                  .join(", ")
                              : p.remark || "—"}
                          </td>
                          <td className={profileTd}>
                            {paymentModeLabel(p.mode)}
                          </td>
                          <td
                            className={cn(
                              profileTd,
                              "text-right text-base font-bold tabular-nums text-brand-green"
                            )}
                          >
                            {formatPaiseINR(p.amountPaise, { decimals: 0 })}
                          </td>
                        </ProfileTableRow>
                      ))}
                    </ProfileTableBody>
                  </ProfileTable>
                </div>
              </>
            )}
          </ProfilePanel>

          {profile.legacyPayments.length > 0 ? (
            <ProfilePanel title="Earlier tax payments">
              <ProfileTable minWidth="560px">
                <ProfileTableHead>
                  <tr>
                    <th className={profileTh}>Date</th>
                    <th className={profileTh}>Campaign</th>
                    <th className={profileTh}>Receipt</th>
                    <th className={cn(profileTh, "text-right")}>Amount</th>
                  </tr>
                </ProfileTableHead>
                <ProfileTableBody>
                  {profile.legacyPayments.map((lp) => (
                    <ProfileTableRow key={lp.id}>
                      <td className={cn(profileTd, "text-muted-foreground")}>
                        {formatInDate(lp.paidOn)}
                      </td>
                      <td className={cn(profileTd, "text-muted-foreground")}>
                        {lp.campaignName} · {lp.financialYear}
                      </td>
                      <td className={profileTd}>
                        {lp.receiptId ? (
                          <Link
                            href={`/receipts/${lp.receiptId}`}
                            className="font-semibold text-maroon hover:underline"
                          >
                            {lp.receiptNumber}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className={cn(profileTd, "text-right font-semibold tabular-nums")}>
                        {formatPaiseINR(lp.amountPaise, { decimals: 0 })}
                      </td>
                    </ProfileTableRow>
                  ))}
                </ProfileTableBody>
              </ProfileTable>
            </ProfilePanel>
          ) : null}
        </div>
      ) : null}

      {activeTab === "history" ? (
        <ProfilePanel
          className="mt-5"
          title="Full history"
          description={`${m.displayId} · newest first`}
        >
          {profile.timeline.length === 0 ? (
            <ProfileEmpty>No history yet.</ProfileEmpty>
          ) : (
            <ProfileTable minWidth="640px">
              <ProfileTableHead>
                <tr>
                  <th className={profileTh}>Date</th>
                  <th className={profileTh}>Event</th>
                  <th className={profileTh}>Details</th>
                  <th className={cn(profileTh, "text-right")}>Amount</th>
                </tr>
              </ProfileTableHead>
              <ProfileTableBody>
                {profile.timeline.map((ev) => (
                  <ProfileTableRow key={ev.id}>
                    <td className={cn(profileTd, "whitespace-nowrap text-muted-foreground")}>
                      {formatInDate(ev.at)}
                    </td>
                    <td className={cn(profileTd, "font-medium")}>
                      {ev.title}
                      {ev.kind === "TAX_DUE" && ev.meta ? (
                        <span className="ml-2">
                          <StatusBadge status={ev.meta as DueStatus} />
                        </span>
                      ) : null}
                    </td>
                    <td className={cn(profileTd, "max-w-xs text-muted-foreground")}>
                      {ev.detail || "—"}
                      {ev.receiptId ? (
                        <>
                          {" "}
                          <Link
                            href={`/receipts/${ev.receiptId}`}
                            className="font-semibold text-maroon hover:underline"
                          >
                            {ev.receiptNumber}
                          </Link>
                        </>
                      ) : null}
                    </td>
                    <td className={cn(profileTd, "text-right tabular-nums")}>
                      {ev.amountPaise ? (
                        <span
                          className={cn(
                            "font-semibold",
                            ev.direction === "IN" && "text-brand-green",
                            ev.direction === "OUT" && "text-maroon"
                          )}
                        >
                          {ev.direction === "IN" ? "+" : ev.direction === "OUT" ? "−" : ""}
                          {formatPaiseINR(ev.amountPaise, { decimals: 0 })}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                  </ProfileTableRow>
                ))}
              </ProfileTableBody>
            </ProfileTable>
          )}
        </ProfilePanel>
      ) : null}

      {activeTab === "pay" ? (
        <ProfilePanel
          className="mt-5 lg:max-w-lg"
          title="Collect payment"
          description="Receipt, income book and balances update together."
          bodyClassName="p-5 sm:p-6"
        >
          {!hasOpenDue ? (
            <p className="mt-4 rounded-2xl bg-cream px-4 py-3 text-sm text-muted-foreground">
              No outstanding tax due. Create a due on Details, or review Full
              history.
            </p>
          ) : (
            <div className="mt-4">
              <RecordPaymentForm
                memberId={m.id}
                defaultAmountRupees={openOutstanding}
                dueId={profile.openDue?.id}
              />
            </div>
          )}
        </ProfilePanel>
      ) : null}
    </>
  );
}