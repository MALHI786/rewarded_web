-- AlterTable
ALTER TABLE "listings" ADD COLUMN     "is_urgent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "phone" TEXT;
