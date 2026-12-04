#!/usr/bin/env node
/**
 * Import Excel sheets into Supabase Postgres.
 * Default: dry-run report only.
 * Write: node scripts/import-all.mjs --confirm
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import XLSX from "xlsx";
import pg from "pg";

const CONFIRM = process.argv.includes("--confirm");
const ROOT = process.cwd();
const DATA = path.join(ROOT, "data/imports");

function normalizeName(raw) {
  return String(raw || "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[.\u00a0]/g, " ")
    .replace(/[()[\]{}]/g, " ")
    .replace(/[,/|\\-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parseMoney(value) {
  if (value == null || value === "") return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const n = Number(String(value).replace(/[₹,\s]/g, "").replace(/−/g, "-"));
  return Number.isFinite(n) ? n : null;
}

function parseLooseDate(value) {
  if (value == null || value === "") return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  const s = String(value).trim();
  const months = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };
  let m = s.match(/^(\d{1,2})[-\s]([A-Za-z]{3})[-\s](\d{2,4})$/);
  if (m) {
    const mon = months[m[2].toLowerCase()];
    if (mon != null) {
      let year = Number(m[3]);
      if (year < 100) year += 2000;
      return new Date(year, mon, Number(m[1]));
    }
  }
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/);
  if (m) {
    const mon = months[m[2].toLowerCase()];
    if (mon != null) return new Date(Number(m[3]), mon, Number(m[1]));
  }
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

function readSheet(file, sheetName) {
  const wb = XLSX.readFile(path.join(DATA, file), { cellDates: true });
  const name = sheetName || wb.SheetNames[0];
  return XLSX.utils.sheet_to_json(wb.Sheets[name], {
    header: 1,
    defval: null,
    raw: false,
  });
}

function matchName(rawName, candidates) {
  const needle = normalizeName(rawName);
  if (!needle) return { status: "unmatched", score: 0 };
  const exact = candidates.find((c) => c.nameNormalized === needle);
  if (exact) return { status: "exact", member: exact, score: 1 };

  const needleTokens = needle.split(" ").filter(Boolean);
  let best = null;
  for (const c of candidates) {
    const ct = c.nameNormalized.split(" ").filter(Boolean);
    const setA = new Set(needleTokens);
    const setB = new Set(ct);
    let inter = 0;
    for (const t of setA) if (setB.has(t)) inter += 1;
    const jaccard =
      setA.size + setB.size - inter === 0
        ? 0
        : inter / (setA.size + setB.size - inter);
    let incl = 0;
    if (needle === c.nameNormalized) incl = 1;
    else if (needle.includes(c.nameNormalized) || c.nameNormalized.includes(needle)) {
      incl =
        Math.min(needle.length, c.nameNormalized.length) /
        Math.max(needle.length, c.nameNormalized.length);
    }
    const score = Math.max(jaccard, incl);
    if (!best || score > best.score) best = { member: c, score };
  }
  if (best && best.score >= 0.55) {
    return { status: "fuzzy", member: best.member, score: best.score };
  }
  return { status: "unmatched", score: best?.score ?? 0 };
}

function mapCategory(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!s) return null;
  if (s.includes("home") || s.includes("rent") || s.includes("வாடகை") || s.includes("வீடு") || s.includes("கடை"))
    return "Home Rent";
  if (s.includes("temple") || s.includes("கோவில்") || s.includes("அம்மன்") || s.includes("திருவிழா"))
    return "Temple";
  if (s.includes("salary") || s.includes("சம்பள")) return "Salary";
  if (s.includes("grocer") || s.includes("கடை பொருள்") || s.includes("மாதக்கடை"))
    return "Groceries";
  if (s.includes("eb") || s.includes("e.b")) return "EB Bill";
  if (s.includes("festival") || s.includes("திருவிழா")) return "Festival";
  return null;
}

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL missing");

  const report = {
    mode: CONFIRM ? "WRITE" : "DRY_RUN",
    members: { count: 0 },
    tax: {
      campaign: "2026 பொங்கல் வரி",
      payments: 0,
      sum: 0,
      sheetTotal: 213850,
      mismatch: 0,
      exact: 0,
      fuzzy: 0,
      unmatched: [],
    },
    ledger: { named: 0, undated: 0, orphanAmounts: 0, income: 0, expense: 0 },
    cashbook: { count: 0 },
    loans: { count: 0, principal0: 0 },
    festival: { count: 0, sum: 0, sheetTotal: 373547, mismatch: 0 },
    warnings: [],
  };

  // ---- parse ----
  const memberRows = readSheet("members.xlsx");
  const members = [];
  for (const r of memberRows.slice(1)) {
    const name = String(r[1] || "").trim();
    if (!name) continue;
    members.push({
      id: randomUUID(),
      memberNo: Number(r[0]) || null,
      name,
      nameNormalized: normalizeName(name),
      remark: String(r[2] || "").trim() || null,
    });
  }
  report.members.count = members.length;

  const taxRows = readSheet("pongal-tax-2026.xlsx", "Sheet1");
  const taxPayments = [];
  for (const r of taxRows.slice(2)) {
    const name = String(r[1] || "").trim();
    const amt = parseMoney(r[2]);
    if (!name || /^total$/i.test(name) || amt == null) continue;
    taxPayments.push({ name, amount: amt });
  }
  const taxRows2 = readSheet("pongal-tax-2026.xlsx", "Sheet2");
  for (const r of taxRows2) {
    const name = String(r[0] || "").trim();
    const amt = parseMoney(r[1]);
    if (name && amt != null) taxPayments.push({ name, amount: amt });
  }
  report.tax.payments = taxPayments.length;
  report.tax.sum = taxPayments.reduce((a, b) => a + b.amount, 0);
  report.tax.mismatch = Math.round((report.tax.sum - report.tax.sheetTotal) * 100) / 100;
  if (report.tax.mismatch !== 0) {
    report.warnings.push(
      `Tax total mismatch: imported sum ₹${report.tax.sum} vs sheet TOTAL ₹${report.tax.sheetTotal} (Δ ₹${report.tax.mismatch})`
    );
  }

  const candidates = members.map((m) => ({
    id: m.id,
    name: m.name,
    nameNormalized: m.nameNormalized,
  }));
  for (const p of taxPayments) {
    const m = matchName(p.name, candidates);
    p.match = m;
    if (m.status === "exact") report.tax.exact += 1;
    else if (m.status === "fuzzy") report.tax.fuzzy += 1;
    else report.tax.unmatched.push(p.name);
  }

  const ledgerRows = readSheet("ledger-feb-apr.xlsx");
  const ledgerEntries = [];
  for (const r of ledgerRows.slice(1)) {
    const date = parseLooseDate(r[0]);
    const party = String(r[1] || "").trim();
    const income = parseMoney(r[2]) || 0;
    const expense = parseMoney(r[3]) || 0;
    if (!party && income === 0 && expense === 0) continue;
    // skip grand total rows
    if (!party && income > 100000 && expense > 100000) continue;
    if (!party && income === 0 && expense === 0) continue;

    if (!party) {
      if (income === 0 && expense === 0) continue;
      ledgerEntries.push({
        entryDate: null,
        hasNoDate: true,
        partyName: "(பெயர் இல்லை — சரிபார்க்கவும்)",
        income,
        expense,
        remark: "Imported orphan amount from வரவு செலவு.xlsx",
        categoryHint: null,
        orphan: true,
      });
      report.ledger.orphanAmounts += 1;
      continue;
    }

    ledgerEntries.push({
      entryDate: date,
      hasNoDate: !date,
      partyName: party,
      income,
      expense,
      remark: "Imported from வரவு செலவு.xlsx",
      categoryHint: mapCategory(party),
      orphan: false,
    });
    report.ledger.named += 1;
    if (!date) report.ledger.undated += 1;
  }
  report.ledger.income = ledgerEntries.reduce((a, b) => a + b.income, 0);
  report.ledger.expense = ledgerEntries.reduce((a, b) => a + b.expense, 0);
  if (report.ledger.orphanAmounts) {
    report.warnings.push(
      `${report.ledger.orphanAmounts} ledger rows have amounts but no description — imported as flagged orphans`
    );
  }

  const cashRows = readSheet("cashbook-nov-2026.xlsx", "Cashbook Report");
  const headerIdx = cashRows.findIndex((r) => r[0] === "Date" && r[1] === "Name");
  const cashEntries = [];
  for (const r of cashRows.slice(headerIdx + 1)) {
    const name = String(r[1] || "").trim();
    if (!name) continue;
    cashEntries.push({
      entryDate: parseLooseDate(r[0]),
      hasNoDate: !parseLooseDate(r[0]),
      partyName: name,
      account: String(r[2] || "").toLowerCase().includes("bank") ? "BANK" : "CASH_BOOK",
      remark: [r[3], "Imported from Cashbook Nov 2026"].filter(Boolean).join(" · "),
      categoryHint: mapCategory(r[4]) || mapCategory(name),
      categoryRaw: String(r[4] || "").trim() || null,
      income: parseMoney(r[5]) || 0,
      expense: parseMoney(r[6]) || 0,
    });
  }
  report.cashbook.count = cashEntries.length;

  let loanRows = [];
  for (const lf of ["loans-interest.xlsx", "loans-vaddi.xlsx"]) {
    const p = path.join(DATA, lf);
    if (!fs.existsSync(p)) continue;
    const rows = readSheet(lf);
    if (rows.length > 1) {
      loanRows = rows;
      break;
    }
  }
  const loans = [];
  for (const r of loanRows.slice(1)) {
    const name = String(r[0] || "").trim();
    if (!name) continue;
    const principal = parseMoney(r[1]) || 0;
    const interest = parseMoney(r[2]) || parseMoney(r[3]) || 0;
    const interestNext =
      parseMoney(r[4]) ?? parseMoney(r[3]) ?? interest;
    loans.push({ name, principal, interest, interestNext });
    if (principal === 0) report.loans.principal0 += 1;
  }
  report.loans.count = loans.length;

  const festRows = readSheet("festival.xlsx");
  const festItems = [];
  for (const r of festRows) {
    const desc = String(r[0] || "").trim();
    const amt = parseMoney(r[1]);
    if (!desc || /^total$/i.test(desc) || amt == null) continue;
    festItems.push({
      description: desc,
      amount: amt,
      isAdvance: /அட்வான்ஸ்|advance/i.test(desc),
      vendorName: desc.replace(/\s*அட்வான்ஸ்\s*/gi, " ").trim() || desc,
    });
  }
  report.festival.count = festItems.length;
  report.festival.sum = festItems.reduce((a, b) => a + b.amount, 0);
  report.festival.mismatch =
    Math.round((report.festival.sum - report.festival.sheetTotal) * 100) / 100;
  if (report.festival.mismatch !== 0) {
    report.warnings.push(
      `Festival total mismatch: line items ₹${report.festival.sum} vs sheet total ₹${report.festival.sheetTotal} (Δ ₹${report.festival.mismatch}) — matches the known ₹726 issue`
    );
  }

  const reportPath = path.join(DATA, `import-report-${Date.now()}.json`);
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  console.log(`\nReport written: ${reportPath}`);

  if (!CONFIRM) {
    console.log("\nDry-run only. Re-run with --confirm to write to the database.");
    return;
  }

  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();

  try {
    await client.query("BEGIN");

    // Clear previous importable operational data (keep settings/categories/app_users)
    await client.query(`
      truncate table
        tax_payments, tax_assessments, tax_campaigns,
        loan_repayments, interest_postings, loans,
        festival_line_items, festival_events,
        rent_payments, rent_rates, leases, properties,
        ledger_entries,
        member_merges, members,
        receipts, vouchers, whatsapp_messages, audit_logs
      restart identity cascade
    `);

    // Members
    for (const m of members) {
      await client.query(
        `insert into members (id, "memberNo", name, "nameNormalized", remark, status, "isNonMemberPayer", "whatsappOptIn", "createdAt", "updatedAt")
         values ($1,$2,$3,$4,$5,'ACTIVE',false,false,NOW(),NOW())`,
        [m.id, m.memberNo, m.name, m.nameNormalized, m.remark]
      );
    }

    // Categories map
    const catRes = await client.query(`select id, name from ledger_categories`);
    const catByName = new Map(catRes.rows.map((r) => [r.name, r.id]));

    async function ensureCategory(name) {
      if (!name) return null;
      if (catByName.has(name)) return catByName.get(name);
      const id = createHash("sha1").update(name).digest("hex").slice(0, 24);
      await client.query(
        `insert into ledger_categories (id, name, "isSystem", "isDeathFund", "createdAt")
         values ($1,$2,false,false,NOW()) on conflict (name) do nothing`,
        [id, name]
      );
      const again = await client.query(`select id from ledger_categories where name=$1`, [name]);
      const cid = again.rows[0]?.id ?? null;
      if (cid) catByName.set(name, cid);
      return cid;
    }

    // Tax campaign
    const campaignId = randomUUID();
    await client.query(
      `insert into tax_campaigns (id, name, "financialYear", "standardAmount", "halfAmount", "isActive", "createdAt", "updatedAt")
       values ($1,$2,'2026-27',1300,650,true,NOW(),NOW())`,
      [campaignId, "2026 பொங்கல் வரி"]
    );

    // Assessments for all active members at standard amount
    for (const m of members) {
      await client.query(
        `insert into tax_assessments (id, "campaignId", "memberId", "dueAmount", "createdAt", "updatedAt")
         values ($1,$2,$3,1300,NOW(),NOW())`,
        [randomUUID(), campaignId, m.id]
      );
    }

    // Tax payments
    for (const p of taxPayments) {
      let memberId = null;
      if (p.match.status === "exact" || p.match.status === "fuzzy") {
        memberId = p.match.member.id;
      } else {
        // create non-member payer
        memberId = randomUUID();
        await client.query(
          `insert into members (id, name, "nameNormalized", status, "isNonMemberPayer", "whatsappOptIn", remark, "createdAt", "updatedAt")
           values ($1,$2,$3,'ACTIVE',true,false,'Non-member payer (tax import)',NOW(),NOW())`,
          [memberId, p.name, normalizeName(p.name)]
        );
        candidates.push({
          id: memberId,
          name: p.name,
          nameNormalized: normalizeName(p.name),
        });
      }

      // adjust assessment if half/custom
      if (memberId && p.amount !== 1300) {
        await client.query(
          `update tax_assessments set "dueAmount"=$1, "updatedAt"=NOW()
           where "campaignId"=$2 and "memberId"=$3`,
          [p.amount, campaignId, memberId]
        );
      }

      await client.query(
        `insert into tax_payments (id, "campaignId", "memberId", "payerName", amount, "paidOn", mode, remark, "createdAt", "updatedAt")
         values ($1,$2,$3,$4,$5,$6,'CASH',$7,NOW(),NOW())`,
        [
          randomUUID(),
          campaignId,
          memberId,
          p.name,
          p.amount,
          new Date(2026, 0, 15),
          p.match.status === "fuzzy"
            ? `Fuzzy match → ${p.match.member.name}`
            : p.match.status === "unmatched"
              ? "Created as non-member payer"
              : null,
        ]
      );
    }

    // Ledger + cashbook
    for (const e of [...ledgerEntries, ...cashEntries]) {
      const categoryId = await ensureCategory(e.categoryHint || e.categoryRaw);
      await client.query(
        `insert into ledger_entries (id, "entryDate", "hasNoDate", "partyName", account, "categoryId", remark, income, expense, "createdAt", "updatedAt")
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW(),NOW())`,
        [
          randomUUID(),
          e.entryDate,
          e.hasNoDate ?? !e.entryDate,
          e.partyName,
          e.account || "CASH_BOOK",
          categoryId,
          e.remark || null,
          e.income,
          e.expense,
        ]
      );
    }

    // Loans
    for (const l of loans) {
      const m = matchName(l.name, candidates);
      await client.query(
        `insert into loans (id, "borrowerId", "borrowerName", principal, "interestAccrued", "startDate", "isClosed", remark, "createdAt", "updatedAt")
         values ($1,$2,$3,$4,$5,$6,false,$7,NOW(),NOW())`,
        [
          randomUUID(),
          m.status === "unmatched" ? null : m.member.id,
          l.name,
          l.principal,
          l.interest,
          new Date(2024, 3, 1),
          `Next quarter interest (sheet): ₹${l.interestNext}`,
        ]
      );
    }

    // Festival
    const eventId = randomUUID();
    await client.query(
      `insert into festival_events (id, name, "financialYear", budget, note, "createdAt", "updatedAt")
       values ($1,$2,'2026-27',$3,$4,NOW(),NOW())`,
      [
        eventId,
        "திருவிழா / festival accounts",
        report.festival.sheetTotal,
        `Sheet total ₹${report.festival.sheetTotal}; line items sum ₹${report.festival.sum}; Δ ₹${report.festival.mismatch}`,
      ]
    );
    for (const item of festItems) {
      await client.query(
        `insert into festival_line_items (id, "eventId", "vendorName", description, amount, "isAdvance", "createdAt", "updatedAt")
         values ($1,$2,$3,$4,$5,$6,NOW(),NOW())`,
        [
          randomUUID(),
          eventId,
          item.vendorName,
          item.description,
          item.amount,
          item.isAdvance,
        ]
      );
    }

    await client.query("COMMIT");
    console.log("\n✅ Import committed to Supabase.");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
