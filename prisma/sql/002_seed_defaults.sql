-- Default settings row (single-tenant)
INSERT INTO settings (
  id, "communityName", "communityNameEn", address,
  "fyStartMonth", "fyStartDay",
  "receiptPrefix", "expenseVoucherPrefix",
  "nextReceiptNumber", "nextExpenseNumber",
  currency, "interestRateMonthly", "interestPostMonths",
  "backupFrequency", "backupTime", "backupRetainDays", "updatedAt"
) VALUES (
  'default',
  '24 மனை தெலுங்கு செட்டியார் சமூகம்',
  '24 Manai Telugu Chettiar Samugam',
  'Rajapalayam, Tamil Nadu',
  4, 1,
  'R', 'EXP',
  1, 1,
  'INR', 0.025, 3,
  'supabase', 'automatic', 30, NOW()
) ON CONFLICT (id) DO NOTHING;

INSERT INTO ledger_categories (id, name, "nameTamil", "isSystem", "isDeathFund", "createdAt")
VALUES
  ('cat_home_rent', 'Home Rent', NULL, true, false, NOW()),
  ('cat_temple', 'Temple', NULL, true, false, NOW()),
  ('cat_salary', 'Salary', NULL, true, false, NOW()),
  ('cat_groceries', 'Groceries', NULL, true, false, NOW()),
  ('cat_eb', 'EB Bill', NULL, true, false, NOW()),
  ('cat_festival', 'Festival', NULL, true, false, NOW()),
  ('cat_death_fund', 'Death fund dues', 'மரண நிதி', true, true, NOW())
ON CONFLICT (name) DO NOTHING;
