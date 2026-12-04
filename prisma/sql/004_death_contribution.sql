-- Member deceased status + configurable death-fund contribution (paise)
ALTER TYPE "MemberStatus" ADD VALUE IF NOT EXISTS 'DECEASED';

ALTER TABLE settings
  ADD COLUMN IF NOT EXISTS "deathContributionPaise" BIGINT NOT NULL DEFAULT 2000;