-- AlterTable
ALTER TABLE "SupplierDocument" ADD COLUMN     "content" BYTEA,
ADD COLUMN     "contentType" TEXT,
ALTER COLUMN "url" DROP NOT NULL;
