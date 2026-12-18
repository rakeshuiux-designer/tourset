-- AlterTable
ALTER TABLE "Package" ADD COLUMN     "flightIncluded" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hotelCategory" TEXT,
ADD COLUMN     "packageType" TEXT NOT NULL DEFAULT 'FIT',
ADD COLUMN     "themes" TEXT;

-- AlterTable
ALTER TABLE "PackageDay" ADD COLUMN     "hotelName" TEXT,
ADD COLUMN     "nightStay" TEXT,
ADD COLUMN     "places" TEXT,
ADD COLUMN     "transfer" TEXT;
