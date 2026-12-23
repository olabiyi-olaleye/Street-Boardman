-- FEAT-086: set when a matched BVN/NIN shows the user is under 18.
ALTER TABLE "User" ADD COLUMN "ageRestrictedAt" TIMESTAMP(3);
