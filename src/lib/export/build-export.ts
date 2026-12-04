import "server-only";

import * as XLSX from "xlsx";
import { dueKindLabel, paymentModeLabel, taxCategoryLabel } from "@/lib/labels";
import type { ExportKind } from "@/lib/export/types";
export type { ExportKind } from "@/lib/export/types";
import { listMembers } from "@/lib/data/members";
import { getTaxBoard } from "@/lib/data/tax-board";
import { listLedgerEntries } from "@/lib/data/ledger";
import { listLoans } from "@/lib/data/loans";
import { getFestivalSummary, listFestivalEvents } from "@/lib/data/festivals";
import { prisma } from "@/lib/prisma";
import { paiseToRupeeDecimal } from "@/lib/money-paise";
import { OPENING_BALANCE_TAX_YEAR } from "@/lib/finance/opening-balance";

function sheetFromRows(rows: unknown[][], name: string, wb: XLSX.WorkBook) {
  const ws = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
}

function fileStamp() {
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  })
    .format(new Date())
    .replace(/\s/g, "-");
}

export function exportFilename(kind: ExportKind): string {
  return `samugam-${kind}-${fileStamp()}.xlsx`;
}

export async function buildExportWorkbook(kind: ExportKind): Promise<Buffer> {
  const wb = XLSX.utils.book_new();

  switch (kind) {
    case "members":
    case "member-register": {
      const { rows } = await listMembers({ taxFilter: "all" });
      const opening = await prisma.taxDue.findMany({
        where: { taxYear: OPENING_BALANCE_TAX_YEAR, kind: "ARREARS" },
        select: { memberId: true, amountPaise: true },
      });
      const openByMember = new Map(
        opening.map((o) => [o.memberId, Number(paiseToRupeeDecimal(o.amountPaise))])
      );
      const header =
        kind === "member-register"
          ? ["வ.எண்", "பெயர்", "குறிப்பு", "தொலைபேசி", "வரி வகை", "திறப்பு இருப்பு (₹)"]
          : [
              "Member No",
              "Name",
              "Remark",
              "Phone",
              "Tax category",
              "Opening balance (₹)",
              "Outstanding (₹)",
              "Tax status",
            ];
      const data = rows.map((m) => [
        m.memberNo ?? "",
        m.name,
        m.remark ?? "",
        m.phone ?? "",
        taxCategoryLabel(m.taxCategory),
        openByMember.get(m.id) ?? 0,
        ...(kind === "member-register"
          ? []
          : [
              m.outstandingPaise
                ? Number(paiseToRupeeDecimal(m.outstandingPaise))
                : 0,
              m.dueStatus ?? "",
            ]),
      ]);
      sheetFromRows([header, ...data], kind === "member-register" ? "Register" : "Members", wb);
      break;
    }
    case "tax": {
      const board = await getTaxBoard({ status: "ALL" });
      const header = [
        "ID",
        "Name",
        "Phone",
        "Remark",
        "Category",
        "Due (₹)",
        "Collected (₹)",
        "Outstanding (₹)",
        "Status",
      ];
      const data = board.rows.map((r) => [
        r.displayId,
        r.name,
        r.phone ?? "",
        r.remark ?? "",
        taxCategoryLabel(r.taxCategory),
        Number(paiseToRupeeDecimal(r.amountPaise)),
        Number(paiseToRupeeDecimal(r.collectedPaise)),
        Number(paiseToRupeeDecimal(r.outstandingPaise)),
        r.status,
      ]);
      sheetFromRows([header, ...data], "Tax", wb);
      break;
    }
    case "ledger":
    case "cashbook": {
      const { entries } = await listLedgerEntries({ limit: 5000 });
      const settings = await prisma.settings.findFirst();
      const opening = settings
        ? Number(settings.cashOpeningPaise) / 100
        : 0;

      const header =
        kind === "cashbook"
          ? ["Date", "Name", "Account", "Remark", "Category", "Income", "Expense", "Balance"]
          : ["Date", "Party", "Category", "Income (₹)", "Expense (₹)", "Balance (₹)", "Remark"];

      const chrono = [...entries].reverse();
      let run = opening;
      const rows: unknown[][] = [];
      if (kind === "cashbook") {
        rows.push(["Opening balance", "", "Cashbook", "", "", opening, 0, opening]);
      }
      for (const e of chrono) {
        const inc = Number(e.income);
        const exp = Number(e.expense);
        run += inc - exp;
        const date =
          e.hasNoDate || !e.entryDate
            ? ""
            : new Intl.DateTimeFormat("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }).format(e.entryDate);
        if (kind === "cashbook") {
          rows.push([
            date,
            e.partyName,
            e.account === "BANK" ? "Bank" : "Cashbook",
            e.remark ?? "",
            e.category?.name ?? "",
            inc || "",
            exp || "",
            Math.round(run * 100) / 100,
          ]);
        } else {
          rows.push([
            date,
            e.partyName,
            e.category?.name ?? "",
            inc || "",
            exp || "",
            Math.round(run * 100) / 100,
            e.remark ?? "",
          ]);
        }
      }
      sheetFromRows([header, ...rows], kind === "cashbook" ? "Cashbook" : "Ledger", wb);
      break;
    }
    case "receipts": {
      const receipts = await prisma.receipt.findMany({
        orderBy: [{ issuedOn: "desc" }, { number: "desc" }],
        take: 2000,
      });
      const header = [
        "Receipt No",
        "Date",
        "Payer",
        "Purpose",
        "Mode",
        "Amount (₹)",
        "Void",
      ];
      const data = receipts.map((r) => [
        r.fullNumber,
        r.issuedOn.toISOString().slice(0, 10),
        r.payerName,
        r.purpose ?? "",
        paymentModeLabel(r.mode),
        r.amountPaise != null
          ? Number(paiseToRupeeDecimal(r.amountPaise))
          : Number(r.amount),
        r.voidedAt ? "Yes" : "",
      ]);
      sheetFromRows([header, ...data], "Receipts", wb);
      break;
    }
    case "loans": {
      const data = await listLoans();
      const header = [
        "பெயர்கள்",
        "அசல் (₹)",
        "வட்டி (₹)",
        "Next quarter (₹)",
        "Start",
        "Remark",
      ];
      const rows = data.rows.map((l) => [
        l.borrowerName,
        l.principal,
        l.interest,
        Math.round(l.nextQuarter * 100) / 100,
        l.startDate.toISOString().slice(0, 10),
        l.remark ?? "",
      ]);
      sheetFromRows([header, ...rows], "Loans", wb);
      const postings = await prisma.interestPosting.findMany({
        include: { loan: { select: { borrowerName: true } } },
        orderBy: { postedOn: "desc" },
        take: 500,
      });
      if (postings.length) {
        sheetFromRows(
          [
            ["Borrower", "Posted on", "Amount (₹)", "Months", "Rate", "Note"],
            ...postings.map((p) => [
              p.loan.borrowerName,
              p.postedOn.toISOString().slice(0, 10),
              Number(p.amount),
              p.months,
              Number(p.rateUsed),
              p.note ?? "",
            ]),
          ],
          "Interest postings",
          wb
        );
      }
      break;
    }
    case "festival": {
      const events = await listFestivalEvents();
      for (const ev of events) {
        const full = await getFestivalSummary(ev.id);
        if (!full) continue;
        const header = ["விவரங்கள்", "தொகை (₹)", "Advance?"];
        const lines = full.event.lineItems.map((li) => [
          li.description || li.vendorName,
          Number(li.amount),
          li.isAdvance ? "Yes" : "",
        ]);
        const total = lines.reduce((s, r) => s + Number(r[1] || 0), 0);
        sheetFromRows(
          [header, ...lines, ["TOTAL", total, ""]],
          ev.name.slice(0, 28),
          wb
        );
      }
      if (wb.SheetNames.length === 0) {
        sheetFromRows([["விவரங்கள்", "தொகை"]], "Festival", wb);
      }
      break;
    }
    default:
      sheetFromRows([["No data"]], "Empty", wb);
  }

  // dues summary sheet for members export
  if (kind === "members") {
    const dues = await prisma.taxDue.findMany({
      include: { member: { select: { name: true, memberNo: true } } },
      orderBy: [{ memberId: "asc" }, { taxYear: "asc" }],
    });
    sheetFromRows(
      [
        ["Member", "Year", "Kind", "Due (₹)", "Waived (₹)", "Note"],
        ...dues.map((d) => [
          d.member.name,
          d.taxYear,
          dueKindLabel(d.kind, d.taxYear),
          Number(paiseToRupeeDecimal(d.amountPaise)),
          Number(paiseToRupeeDecimal(d.waivedPaise)),
          d.note ?? "",
        ]),
      ],
      "All dues",
      wb
    );
  }

  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}