-- AlterTable
ALTER TABLE "Enquiry" ADD COLUMN     "childrenAges" TEXT,
ADD COLUMN     "dropLocation" TEXT,
ADD COLUMN     "endDate" TIMESTAMP(3),
ADD COLUMN     "infants" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "pickupLocation" TEXT,
ADD COLUMN     "roomOccupancy" TEXT,
ADD COLUMN     "rooms" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "totalBudget" INTEGER,
ADD COLUMN     "whatsapp" TEXT;

-- AlterTable
ALTER TABLE "Itinerary" ADD COLUMN     "discountAmount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "marginType" TEXT NOT NULL DEFAULT 'PERCENT',
ADD COLUMN     "marginValue" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "paxAdults" INTEGER NOT NULL DEFAULT 2,
ADD COLUMN     "paxChildren" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "quotationRef" TEXT,
ADD COLUMN     "rooms" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "seasonSurcharge" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "sellingPrice" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "snapshot" TEXT,
ADD COLUMN     "supplierCost" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "taxAmount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "taxPercent" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "vehicleType" TEXT,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "ItineraryItem" ADD COLUMN     "cost" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "VehicleRule" (
    "id" TEXT NOT NULL,
    "minPax" INTEGER NOT NULL,
    "maxPax" INTEGER NOT NULL,
    "vehicleName" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "luggage" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "VehicleRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeasonSurcharge" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "surchargePercent" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SeasonSurcharge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Itinerary_quotationRef_key" ON "Itinerary"("quotationRef");
