# Phase A review — finance foundation

**Status:** Applied to live Supabase (additive). Stopped before Phase B.

## Decisions locked in

| Decision | Choice |
|----------|--------|
| Money unit | Integer **paise** (`BIGINT`) |
| Legacy cashbook | Kept parallel (`income`/`expense` Decimal) until Integrity cutover |
| Backup | JSON dump under `backups/pre-phase-a-*` (pg_dump not installed locally) |

## What was applied

1. Backup of all 22 public tables → `backups/pre-phase-a-2026-11-28T11-11-43-048Z/`
2. SQL: `prisma/sql/003a_audit_action_enum.sql` + `003_phase_a_finance.sql`
3. RLS forced on new tables
4. Prisma schema + client regenerated
5. Helper: `src/lib/money-paise.ts` (+ unit tests)

## New / extended objects

- **Enums:** `TaxCategory`, `DeactivateDuesPolicy`, `LedgerDirection`, `LedgerSourceType`, `DueKind`; audit actions VOID/REVERSE/WAIVE/MERGE/DEACTIVATE/REACTIVATE/APPROVE/LOCK
- **Tables:** `tax_dues`, `money_payments`, `payment_allocations`, `member_notes`, `period_locks`, `cash_closings`
- **Settings:** `taxStandardPaise` (130000), `taxHalfPaise` (65000), backdate/waive controls, cash/bank opening paise
- **Members:** tax category fields + deactivate fields
- **Ledger:** additive SoT columns (`amountPaise`, `direction`, `memberId`, `sourceType`/`sourceId`, receipt/voucher, void/reversal, `idempotencyKey`)
- **Receipts/vouchers/loans/rent/festival:** paise mirrors + void fields where relevant

## Backfill results

| Check | Result |
|-------|--------|
| `tax_assessments` → `tax_dues` | **141 = 141** (1:1) |
| Campaign paise | 130000 / 65000 |
| Active members missing open-year TAX due | **1** (repair tool in Phase D) |
| Imported `tax_payments` amounts | **Unchanged** |
| Legacy ledger rows | Untouched (`amountPaise` null) |

## App behaviour (unchanged in Phase A)

- Add member still only inserts `members`
- No payment UI, no profile, no ledger posting yet
- Existing pages should keep working (additive schema)

## Next phase (needs your OK)

**Phase B — Ledger + payment engine:** single transaction (allocate → receipt → ledger IN → audit), idempotency, void/reversal.

## Rollback note

Restore from `backups/pre-phase-a-*` JSON if required (no pg_dump). Prefer forward-fix; new tables can be left unused.
