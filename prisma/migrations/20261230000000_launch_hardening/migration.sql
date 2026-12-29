ALTER TYPE "OtpPurpose" ADD VALUE 'STAFF_INVITE';
ALTER TYPE "BookingStatus" ADD VALUE 'NO_SHOW';
ALTER TABLE "User" ADD COLUMN "deletedAt" TIMESTAMP(3);
ALTER TABLE "StoreMember" ADD COLUMN "isOwner" BOOLEAN NOT NULL DEFAULT false;
-- cuids sort by creation time, so the lowest admin id is the founder.
UPDATE "StoreMember" SET "isOwner" = true
WHERE id IN (SELECT DISTINCT ON ("storeId") id FROM "StoreMember" WHERE role = 'ADMIN' AND active ORDER BY "storeId", id);
ALTER TYPE "SecurityEventType" ADD VALUE 'ACCOUNT_DELETED';
ALTER TYPE "SecurityEventType" ADD VALUE 'STORE_DELETED';
