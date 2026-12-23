-- FEAT-099: set at login when a Better/Boardman PIN is shorter than 6 digits.
ALTER TABLE "User" ADD COLUMN "shortPin" BOOLEAN NOT NULL DEFAULT false;
