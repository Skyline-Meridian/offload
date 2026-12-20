-- CreateEnum
CREATE TYPE "NewsletterGuestStatus" AS ENUM ('PENDING', 'SUBSCRIBED', 'UNSUBSCRIBED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "newsletterTag" TEXT;

-- CreateTable
CREATE TABLE "NewsletterGuest" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "status" "NewsletterGuestStatus" NOT NULL DEFAULT 'PENDING',
    "confirmTokenHash" TEXT,
    "confirmTokenExpiresAt" TIMESTAMP(3),
    "kitTag" TEXT,
    "source" TEXT NOT NULL DEFAULT 'footer',
    "consentVersion" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "confirmedAt" TIMESTAMP(3),
    "unsubscribedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NewsletterGuest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterGuest_email_key" ON "NewsletterGuest"("email");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterGuest_confirmTokenHash_key" ON "NewsletterGuest"("confirmTokenHash");

-- CreateIndex
CREATE INDEX "NewsletterGuest_status_requestedAt_idx" ON "NewsletterGuest"("status", "requestedAt");
