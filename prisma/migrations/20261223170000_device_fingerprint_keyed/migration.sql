-- FEAT-106 (ASVS O12): device checks are now an HMAC. The old values were
-- unkeyed SHA-256 of IP + browser, reversible by brute force, and could
-- never match the new ones anyway, so they are cleared.
UPDATE "User" SET "deviceFingerprint" = NULL WHERE "deviceFingerprint" IS NOT NULL;
