-- Enable Row Level Security on all app tables with NO public policies.
-- PostgREST (anon / authenticated) cannot read or write.
-- Server-side Prisma uses the database owner / service connection and bypasses RLS.

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'app_users',
    'settings',
    'audit_logs',
    'members',
    'member_merges',
    'tax_campaigns',
    'tax_assessments',
    'tax_payments',
    'properties',
    'leases',
    'rent_rates',
    'rent_payments',
    'ledger_categories',
    'ledger_entries',
    'loans',
    'interest_postings',
    'loan_repayments',
    'festival_events',
    'festival_line_items',
    'receipts',
    'vouchers',
    'whatsapp_messages',
    'member_notes',
    'tax_dues',
    'money_payments',
    'payment_allocations',
    'period_locks',
    'cash_closings'
  ]
  LOOP
    EXECUTE format('ALTER TABLE IF EXISTS %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE IF EXISTS %I FORCE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;

-- Intentionally no CREATE POLICY statements for anon/authenticated.
-- All data access goes through Next.js server code + Prisma.
