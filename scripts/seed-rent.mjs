#!/usr/bin/env node
import "dotenv/config";
import { randomUUID } from "node:crypto";
import pg from "pg";

function guessType(name) {
  const n = name.toLowerCase();
  if (n.includes("சாவடி") || n.includes("chavadi")) return "CHAVADI";
  if (n.includes("மெடிக்கல்") || n.includes("medical")) return "MEDICAL_SHOP";
  if (n.includes("கடை") || n.includes("shop")) return "SHOP";
  return "HOUSE";
}

function cleanTenant(name) {
  return name
    .replace(/\s*வீடு\s*/g, " ")
    .replace(/\s*கடை\s*/g, " ")
    .replace(/\s*வாடகை\s*/g, " ")
    .replace(/\s*அட்வான்ஸ்\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim() || name;
}

function rentMonthFromPaid(paidOn) {
  return new Date(paidOn.getFullYear(), paidOn.getMonth() - 1, 1);
}

async function main() {
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });
  await client.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `truncate table rent_payments, rent_rates, leases, properties restart identity cascade`
    );

    const { rows } = await client.query(`
      select id, "partyName", income::float as income, "entryDate"
      from ledger_entries
      where income > 0 and (
        "partyName" ilike '%வீடு%' or "partyName" ilike '%கடை%' or "partyName" ilike '%சாவடி%'
        or "partyName" ilike '%மெடிக்கல்%' or "partyName" ilike '%வாடகை%'
      )
      and "partyName" not ilike '%E.B%'
      and "partyName" not ilike '%அட்வான்ஸ்%'
      order by "partyName", "entryDate" nulls last
    `);

    const byParty = new Map();
    for (const r of rows) {
      const key = r.partyName.trim();
      if (!byParty.has(key)) byParty.set(key, []);
      byParty.get(key).push(r);
    }

    let leases = 0;
    for (const [party, payments] of byParty) {
      const type = guessType(party);
      const propertyId = randomUUID();
      await client.query(
        `insert into properties (id, name, type, "isActive", "createdAt", "updatedAt")
         values ($1,$2,$3,true,NOW(),NOW())`,
        [propertyId, party, type]
      );

      const dated = payments.filter((p) => p.entryDate);
      const startDate = dated[0]?.entryDate || new Date(2026, 1, 1);
      const leaseId = randomUUID();
      await client.query(
        `insert into leases (id, "propertyId", "tenantName", "startDate", "isActive", "createdAt", "updatedAt")
         values ($1,$2,$3,$4,true,NOW(),NOW())`,
        [leaseId, propertyId, cleanTenant(party), startDate]
      );

      // rates: unique amounts in chronological order
      const seen = [];
      for (const p of payments) {
        if (!p.entryDate) continue;
        const amt = p.income;
        if (!seen.length || seen[seen.length - 1].amt !== amt) {
          seen.push({ amt, from: p.entryDate });
        }
      }
      if (!seen.length) {
        seen.push({ amt: payments[0].income, from: startDate });
      }
      // first rate effective at lease start
      seen[0].from = startDate;
      for (const rate of seen) {
        await client.query(
          `insert into rent_rates (id, "leaseId", "monthlyRent", "effectiveFrom", note, "createdAt")
           values ($1,$2,$3,$4,$5,NOW())`,
          [
            randomUUID(),
            leaseId,
            rate.amt,
            rate.from,
            seen.length > 1 ? "Imported; revision inferred from ledger amounts" : "Imported from ledger",
          ]
        );
      }

      for (const p of payments) {
        if (!p.entryDate) continue;
        const rentMonth = rentMonthFromPaid(p.entryDate);
        await client.query(
          `insert into rent_payments (id, "leaseId", "rentMonth", amount, "paidOn", mode, remark, "createdAt", "updatedAt")
           values ($1,$2,$3,$4,$5,'CASH',$6,NOW(),NOW())`,
          [
            randomUUID(),
            leaseId,
            rentMonth,
            p.income,
            p.entryDate,
            `From ledger · ${party}`,
          ]
        );
      }
      leases += 1;
    }

    await client.query("COMMIT");
    console.log(`Seeded ${leases} leases/properties from ledger rent lines.`);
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
