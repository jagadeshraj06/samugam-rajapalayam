import Link from "next/link";
import { connection } from "next/server";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/members/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { calcDueStatus } from "@/lib/dues-status";
import { ensureFinanceBootstrap } from "@/lib/finance/bootstrap";
import { normalizeName } from "@/lib/import/normalize";
import { formatMemberId } from "@/lib/member-id";
import { formatPaiseINR } from "@/lib/money-paise";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

export const instant = false;

export default async function UniversalSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await connection();
  const { campaign } = await ensureFinanceBootstrap();
  const { q } = await searchParams;
  const query = q?.trim() ?? "";

  const members = query
    ? await prisma.member.findMany({
        where: {
          deletedAt: null,
          isNonMemberPayer: false,
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { nameNormalized: { contains: normalizeName(query) } },
            { phone: { contains: query } },
            { remark: { contains: query, mode: "insensitive" } },
          ],
        },
        orderBy: [{ memberNo: "asc" }],
        take: 50,
      })
    : [];

  // Also match MEM-0001 style
  const memNo = query.match(/mem-?0*(\d+)/i);
  if (memNo) {
    const byNo = await prisma.member.findFirst({
      where: { memberNo: Number(memNo[1]), deletedAt: null },
    });
    if (byNo && !members.some((m) => m.id === byNo.id)) {
      members.unshift(byNo);
    }
  }

  const dues = await prisma.taxDue.findMany({
    where: {
      campaignId: campaign.id,
      kind: "TAX",
      memberId: { in: members.map((m) => m.id) },
    },
    include: {
      allocations: {
        include: { payment: { select: { voidedAt: true } } },
      },
    },
  });
  const dueByMember = new Map(dues.map((d) => [d.memberId, d]));

  const rows = members.map((m) => {
    const due = dueByMember.get(m.id);
    if (!due) {
      return {
        member: m,
        paidPaise: 0n,
        outstandingPaise: 0n,
        status: null as null,
      };
    }
    const allocated = due.allocations
      .filter((a) => !a.payment.voidedAt)
      .reduce((s, a) => s + a.amountPaise, 0n);
    const calc = calcDueStatus({
      amountPaise: due.amountPaise,
      waivedPaise: due.waivedPaise,
      allocatedPaise: allocated,
    });
    return {
      member: m,
      paidPaise: calc.collectedPaise,
      outstandingPaise: calc.outstandingPaise,
      status: calc.status,
    };
  });

  return (
    <div>
      <PageHeader
        title="Universal search"
        description="Find by name, phone or MEM-ID · opens member statement"
      />

      <section className="bento mb-4 p-4 sm:p-5">
        <form className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
          <input
            name="q"
            defaultValue={query}
            autoFocus
            placeholder="Name, phone or MEM-0001"
            className="h-11 min-h-11 w-full min-w-0 flex-1 rounded-full border border-input bg-white px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-maroon/25"
          />
          <button
            type="submit"
            className={cn(
              buttonVariants({ variant: "yellow", size: "pill" }),
              "min-h-11 w-full shrink-0 sm:w-auto"
            )}
          >
            Search
          </button>
        </form>
      </section>

      <section className="bento overflow-x-auto ring-1 ring-border/35">
        <table className="data-table min-w-[640px]">
          <colgroup>
            <col className="dt-member" />
            <col className="dt-money" />
            <col className="dt-money" />
            <col className="dt-status" />
            <col className="dt-action" />
          </colgroup>
          <thead>
            <tr>
              <th>Member</th>
              <th className="text-right">Paid</th>
              <th className="text-right">Outstanding</th>
              <th>Status</th>
              <th className="text-right">
                <span className="sr-only">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.member.id}>
                <td>
                  <p className="font-medium">
                    {formatMemberId(r.member.memberNo)} · {r.member.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {r.member.phone || r.member.remark || "—"}
                  </p>
                </td>
                <td className="text-right font-medium text-brand-green">
                  {formatPaiseINR(r.paidPaise, { decimals: 0 })}
                </td>
                <td className="text-right font-semibold">
                  {formatPaiseINR(r.outstandingPaise, { decimals: 0 })}
                </td>
                <td>
                  {r.status ? (
                    <StatusBadge status={r.status} />
                  ) : (
                    <span className="text-xs text-muted-foreground">No due</span>
                  )}
                </td>
                <td className="text-right">
                  <Link
                    href={`/members/${r.member.id}?tab=payments`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "min-h-11 rounded-full"
                    )}
                  >
                    Statement
                  </Link>
                </td>
              </tr>
            ))}
            {query && rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  No members match “{query}”.
                </td>
              </tr>
            ) : null}
            {!query ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-10 text-center text-muted-foreground"
                >
                  Type a name, phone or ID to search.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </div>
  );
}
