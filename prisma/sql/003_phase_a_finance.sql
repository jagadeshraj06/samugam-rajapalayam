-- Phase A: finance-grade foundation (additive).
-- Safe to re-run: uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.
-- Does NOT rewrite imported payment amounts.
-- Legacy Decimal columns remain; paise columns added alongside.

BEGIN;

-- Enums
DO $$ BEGIN
  CREATE TYPE "TaxCategory" AS ENUM ('STANDARD', 'HALF', 'CUSTOM', 'EXEMPT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DeactivateDuesPolicy" AS ENUM ('KEEP_PENDING', 'WAIVE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "LedgerDirection" AS ENUM ('IN', 'OUT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "LedgerSourceType" AS ENUM (
    'TAX_PAYMENT', 'RENT_PAYMENT', 'LOAN_DISBURSEMENT', 'LOAN_REPAYMENT',
    'FESTIVAL', 'EXPENSE', 'DONATION', 'OPENING', 'DUE_WAIVE',
    'ADJUSTMENT', 'REVERSAL', 'OTHER'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "DueKind" AS ENUM ('TAX', 'ARREARS', 'ADJUSTMENT', 'OTHER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Settings: tax amounts + controls
ALTER TABLE settings ADD COLUMN IF NOT EXISTS "taxStandardPaise" BIGINT NOT NULL DEFAULT 130000;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS "taxHalfPaise" BIGINT NOT NULL DEFAULT 65000;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS "backdateThresholdDays" INTEGER NOT NULL DEFAULT 7;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS "waiveApprovalLimitPaise" BIGINT NOT NULL DEFAULT 500000;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS "requireApprovalForReversal" BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS "cashOpeningPaise" BIGINT NOT NULL DEFAULT 0;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS "bankOpeningPaise" BIGINT NOT NULL DEFAULT 0;

-- Members: tax category + deactivate
ALTER TABLE members ADD COLUMN IF NOT EXISTS "taxCategory" "TaxCategory";
ALTER TABLE members ADD COLUMN IF NOT EXISTS "taxCustomPaise" BIGINT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS "exemptReason" TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS "deactivatedAt" TIMESTAMPTZ;
ALTER TABLE members ADD COLUMN IF NOT EXISTS "deactivatedById" UUID;
ALTER TABLE members ADD COLUMN IF NOT EXISTS "deactivateReason" TEXT;
ALTER TABLE members ADD COLUMN IF NOT EXISTS "deactivateDuesPolicy" "DeactivateDuesPolicy";

CREATE INDEX IF NOT EXISTS members_phone_idx ON members (phone);

-- Member merges: reversible
ALTER TABLE member_merges
  ADD COLUMN IF NOT EXISTS details JSONB,
  ADD COLUMN IF NOT EXISTS "createdById" UUID,
  ADD COLUMN IF NOT EXISTS "reversedAt" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "reversedById" UUID;

-- Member notes
CREATE TABLE IF NOT EXISTS member_notes (
  id TEXT PRIMARY KEY,
  "memberId" TEXT NOT NULL REFERENCES members(id),
  body TEXT NOT NULL,
  "createdBy" UUID,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS member_notes_member_created_idx
  ON member_notes ("memberId", "createdAt");

-- Tax campaigns: paise + dues generated flag
ALTER TABLE tax_campaigns
  ADD COLUMN IF NOT EXISTS "standardPaise" BIGINT,
  ADD COLUMN IF NOT EXISTS "halfPaise" BIGINT,
  ADD COLUMN IF NOT EXISTS "duesGeneratedAt" TIMESTAMPTZ;

UPDATE tax_campaigns
SET "standardPaise" = ROUND("standardAmount" * 100)::BIGINT
WHERE "standardPaise" IS NULL;

UPDATE tax_campaigns
SET "halfPaise" = ROUND("halfAmount" * 100)::BIGINT
WHERE "halfAmount" IS NOT NULL AND "halfPaise" IS NULL;

-- Soften cascade on assessments/payments → Restrict going forward via new FKs
-- (existing FK names vary; leave old FKs, new tables use Restrict)

-- Tax dues (SoT for what is owed)
CREATE TABLE IF NOT EXISTS tax_dues (
  id TEXT PRIMARY KEY,
  "memberId" TEXT NOT NULL REFERENCES members(id),
  "campaignId" TEXT REFERENCES tax_campaigns(id) ON DELETE RESTRICT,
  "taxYear" TEXT NOT NULL,
  kind "DueKind" NOT NULL DEFAULT 'TAX',
  "amountPaise" BIGINT NOT NULL,
  "waivedPaise" BIGINT NOT NULL DEFAULT 0,
  "waiveReason" TEXT,
  "waivedById" UUID,
  "waivedAt" TIMESTAMPTZ,
  note TEXT,
  "effectiveFrom" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "createdById" UUID,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT tax_dues_member_year_kind UNIQUE ("memberId", "taxYear", kind)
);
CREATE INDEX IF NOT EXISTS tax_dues_campaign_idx ON tax_dues ("campaignId");
CREATE INDEX IF NOT EXISTS tax_dues_year_idx ON tax_dues ("taxYear");

-- Money payments (canonical)
CREATE TABLE IF NOT EXISTS money_payments (
  id TEXT PRIMARY KEY,
  "memberId" TEXT REFERENCES members(id),
  "partyName" TEXT NOT NULL,
  "amountPaise" BIGINT NOT NULL,
  "paidOn" TIMESTAMPTZ NOT NULL,
  mode "PaymentMode" NOT NULL DEFAULT 'CASH',
  account "LedgerAccount" NOT NULL DEFAULT 'CASH_BOOK',
  remark TEXT,
  "idempotencyKey" TEXT NOT NULL UNIQUE,
  "receiptId" TEXT UNIQUE REFERENCES receipts(id),
  "voidedAt" TIMESTAMPTZ,
  "voidReason" TEXT,
  "voidedById" UUID,
  "reversesPaymentId" TEXT REFERENCES money_payments(id),
  "createdById" UUID,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS money_payments_member_paid_idx
  ON money_payments ("memberId", "paidOn");
CREATE INDEX IF NOT EXISTS money_payments_paid_idx ON money_payments ("paidOn");

-- Payment allocations
CREATE TABLE IF NOT EXISTS payment_allocations (
  id TEXT PRIMARY KEY,
  "paymentId" TEXT NOT NULL REFERENCES money_payments(id) ON DELETE RESTRICT,
  "dueId" TEXT NOT NULL REFERENCES tax_dues(id) ON DELETE RESTRICT,
  "amountPaise" BIGINT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT payment_allocations_payment_due UNIQUE ("paymentId", "dueId")
);
CREATE INDEX IF NOT EXISTS payment_allocations_due_idx ON payment_allocations ("dueId");

-- Link legacy tax_payments → money_payments
ALTER TABLE tax_payments
  ADD COLUMN IF NOT EXISTS "moneyPaymentId" TEXT UNIQUE REFERENCES money_payments(id);

-- Receipts: void + paise
ALTER TABLE receipts
  ADD COLUMN IF NOT EXISTS "memberId" TEXT,
  ADD COLUMN IF NOT EXISTS "amountPaise" BIGINT,
  ADD COLUMN IF NOT EXISTS "voidedAt" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "voidReason" TEXT,
  ADD COLUMN IF NOT EXISTS "voidedById" UUID;

CREATE INDEX IF NOT EXISTS receipts_number_idx ON receipts (number);

UPDATE receipts
SET "amountPaise" = ROUND(amount * 100)::BIGINT
WHERE "amountPaise" IS NULL;

-- Vouchers
ALTER TABLE vouchers
  ADD COLUMN IF NOT EXISTS "amountPaise" BIGINT,
  ADD COLUMN IF NOT EXISTS "voidedAt" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "voidReason" TEXT,
  ADD COLUMN IF NOT EXISTS "voidedById" UUID;

-- Ledger SoT columns (legacy income/expense kept)
ALTER TABLE ledger_entries
  ADD COLUMN IF NOT EXISTS "amountPaise" BIGINT,
  ADD COLUMN IF NOT EXISTS direction "LedgerDirection",
  ADD COLUMN IF NOT EXISTS "memberId" TEXT REFERENCES members(id),
  ADD COLUMN IF NOT EXISTS "sourceType" "LedgerSourceType",
  ADD COLUMN IF NOT EXISTS "sourceId" TEXT,
  ADD COLUMN IF NOT EXISTS "moneyPaymentId" TEXT REFERENCES money_payments(id),
  ADD COLUMN IF NOT EXISTS "receiptId" TEXT REFERENCES receipts(id),
  ADD COLUMN IF NOT EXISTS "voucherId" TEXT REFERENCES vouchers(id),
  ADD COLUMN IF NOT EXISTS "createdById" UUID,
  ADD COLUMN IF NOT EXISTS "voidedAt" TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS "voidedById" UUID,
  ADD COLUMN IF NOT EXISTS "voidReason" TEXT,
  ADD COLUMN IF NOT EXISTS "reversesEntryId" TEXT REFERENCES ledger_entries(id),
  ADD COLUMN IF NOT EXISTS "idempotencyKey" TEXT;

DO $$ BEGIN
  ALTER TABLE ledger_entries ADD CONSTRAINT ledger_entries_idempotencyKey_key UNIQUE ("idempotencyKey");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS ledger_entries_member_idx ON ledger_entries ("memberId");
CREATE INDEX IF NOT EXISTS ledger_entries_source_idx ON ledger_entries ("sourceType", "sourceId");
CREATE INDEX IF NOT EXISTS ledger_entries_money_payment_idx ON ledger_entries ("moneyPaymentId");

-- Rent / loan / festival paise mirrors (nullable)
ALTER TABLE rent_rates ADD COLUMN IF NOT EXISTS "monthlyRentPaise" BIGINT;
ALTER TABLE rent_payments ADD COLUMN IF NOT EXISTS "amountPaise" BIGINT;
ALTER TABLE loans
  ADD COLUMN IF NOT EXISTS "principalPaise" BIGINT,
  ADD COLUMN IF NOT EXISTS "interestAccruedPaise" BIGINT;
ALTER TABLE interest_postings ADD COLUMN IF NOT EXISTS "amountPaise" BIGINT;
ALTER TABLE loan_repayments ADD COLUMN IF NOT EXISTS "amountPaise" BIGINT;
ALTER TABLE festival_events ADD COLUMN IF NOT EXISTS "budgetPaise" BIGINT;
ALTER TABLE festival_line_items ADD COLUMN IF NOT EXISTS "amountPaise" BIGINT;

UPDATE rent_rates SET "monthlyRentPaise" = ROUND("monthlyRent" * 100)::BIGINT WHERE "monthlyRentPaise" IS NULL;
UPDATE rent_payments SET "amountPaise" = ROUND(amount * 100)::BIGINT WHERE "amountPaise" IS NULL;
UPDATE loans SET "principalPaise" = ROUND(principal * 100)::BIGINT WHERE "principalPaise" IS NULL;
UPDATE loans SET "interestAccruedPaise" = ROUND("interestAccrued" * 100)::BIGINT WHERE "interestAccruedPaise" IS NULL;
UPDATE festival_line_items SET "amountPaise" = ROUND(amount * 100)::BIGINT WHERE "amountPaise" IS NULL;
UPDATE festival_events SET "budgetPaise" = ROUND(budget * 100)::BIGINT WHERE budget IS NOT NULL AND "budgetPaise" IS NULL;

-- Period locks + cash closing
CREATE TABLE IF NOT EXISTS period_locks (
  id TEXT PRIMARY KEY,
  "periodStart" DATE NOT NULL,
  "periodEnd" DATE NOT NULL,
  label TEXT NOT NULL,
  "lockedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "lockedById" UUID,
  note TEXT,
  CONSTRAINT period_locks_range UNIQUE ("periodStart", "periodEnd")
);

CREATE TABLE IF NOT EXISTS cash_closings (
  id TEXT PRIMARY KEY,
  "closingDate" DATE NOT NULL,
  account "LedgerAccount" NOT NULL DEFAULT 'CASH_BOOK',
  "expectedPaise" BIGINT NOT NULL,
  "countedPaise" BIGINT NOT NULL,
  "differencePaise" BIGINT NOT NULL,
  note TEXT,
  "createdById" UUID,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT cash_closings_date_account UNIQUE ("closingDate", account)
);

-- Backfill tax_dues from tax_assessments (idempotent via unique constraint)
INSERT INTO tax_dues (
  id, "memberId", "campaignId", "taxYear", kind, "amountPaise",
  "waivedPaise", note, "effectiveFrom", "createdAt", "updatedAt"
)
SELECT
  'due_' || a.id,
  a."memberId",
  a."campaignId",
  c."financialYear",
  'TAX'::"DueKind",
  ROUND(a."dueAmount" * 100)::BIGINT,
  0,
  a.note,
  COALESCE(c."startsOn", a."createdAt"),
  a."createdAt",
  NOW()
FROM tax_assessments a
JOIN tax_campaigns c ON c.id = a."campaignId"
ON CONFLICT ("memberId", "taxYear", kind) DO NOTHING;

COMMIT;
