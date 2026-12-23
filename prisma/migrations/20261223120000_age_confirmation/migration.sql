-- FEAT-085: when the user declared they are 18 or older at sign-up.
ALTER TABLE "User" ADD COLUMN "ageConfirmedAt" TIMESTAMP(3);
