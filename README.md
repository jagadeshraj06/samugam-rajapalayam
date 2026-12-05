# 24 மனை தெலுங்கு செட்டியார் சமூகம் (Rajapalayam)

Community association accounts — members, Pongal tax, rent, cash book, loans (வட்டி), festival accounts, receipts and reports.

**Stack:** Next.js 16 · Supabase Postgres · Prisma 7 · Tailwind + shadcn/ui · Zod

## Access

Open `/unlock` and enter `APP_ACCESS_PASSWORD` (no email sign-up). Lock from the avatar menu.

## What’s live

| Module | Status |
|--------|--------|
| Members + search + tax paid/pending badges | Live (Book.xlsx) |
| 2026 Pongal tax + calculated pending | Live |
| Ledger / income book | Live (வரவு செலவு + Nov cashbook) |
| Loans & interest | Live |
| Festival accounts (line-item vs sheet Δ ₹726) | Live |
| Properties & rent (rates, rent month, outstanding) | Live (seeded from ledger) |
| Settings, audit log, backup marker | Live |
| Receipt print (A4) | Live route `/receipts/[id]` |
| Import dry-run / confirm | `npm run import:dry` / `import:confirm` |

## Deploy on Vercel

1. Add **Environment variables** (Production): `DATABASE_URL`, `APP_ACCESS_PASSWORD` (same as local).
2. **Do not** use Supabase’s direct URI (`db.xxxxx.supabase.co:5432`) on Vercel — connections often fail from serverless.
3. In Supabase → **Connect** → **Session pooler** → copy the Postgres URI (host ends with `pooler.supabase.com:5432`). User looks like `postgres.xxxxx`, not `postgres@db.…`.
4. Paste that as `DATABASE_URL` on Vercel → **Redeploy**.
5. Open `https://YOUR_DOMAIN/api/health` — expect `"ok": true`.

## Setup

```bash
cp .env.example .env   # fill DATABASE_URL + APP_ACCESS_PASSWORD + Supabase keys
npm install
npm run db:push
npm run db:rls
npm run import:confirm
npm run seed:rent
npm run dev
```

## Scripts

- `npm run import:dry` — Excel dry-run report (no writes)
- `npm run import:confirm` — write members/tax/ledger/loans/festival
- `npm run seed:rent` — build properties/leases/payments from rent-like ledger lines
- `npm test` — pending, interest, rent revision, receipt numbering

## Conventions

- Money: `Decimal` in DB; display `en-IN` via `formatINR`
- FY: 1 April → 31 March
- RLS on all tables, no public policies; app uses server Prisma only
- Death-fund list deferred; category placeholder exists

## Design

Cream `#F4F1EA`, maroon `#7A130B`, yellow `#FAE900`, green `#0E770F` · Manrope + Noto Sans Tamil · bento cards · pill nav
