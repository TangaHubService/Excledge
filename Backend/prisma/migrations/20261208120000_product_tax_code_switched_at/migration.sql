-- AlterTable
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "taxCodeSwitchedAt" TIMESTAMP(3);

-- Backfill items still awaiting their one tax-type correction with the time their
-- organisation registered for VAT (recorded in the activity log by the VAT switch).
UPDATE "products" p
SET "taxCodeSwitchedAt" = l."switchedAt"
FROM (
  SELECT "organizationId", MAX("createdAt") AS "switchedAt"
  FROM "activity_logs"
  WHERE "description" LIKE 'Organization registered for VAT:%'
    AND "organizationId" IS NOT NULL
  GROUP BY "organizationId"
) l
WHERE p."organizationId" = l."organizationId"
  AND p."taxCodeReviewPending" = true
  AND p."taxCodeSwitchedAt" IS NULL;
