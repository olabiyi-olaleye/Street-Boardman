-- FEAT-087: BVN/NIN hashes become keyed (HMAC). The old keyless SHA-256
-- values can be reversed by brute force and can't be converted without the
-- original numbers, so they are cleared. The match/underage outcome stays.
ALTER TABLE "KycVerification" ALTER COLUMN "valueHash" DROP NOT NULL;
UPDATE "KycVerification" SET "valueHash" = NULL;
