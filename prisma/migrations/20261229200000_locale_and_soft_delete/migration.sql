-- Additive only: existing rows keep working with the defaults.
ALTER TABLE "User" ADD COLUMN "locale" TEXT;
-- Removing staff or a service used to cascade into customers' booking history.
ALTER TABLE "StoreMember" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Service" ADD COLUMN "archived" BOOLEAN NOT NULL DEFAULT false;
