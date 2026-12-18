-- AlterTable
ALTER TABLE "Itinerary" ADD COLUMN     "adultRate" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "childAges" TEXT,
ADD COLUMN     "infants" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "paxCost" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "roomCost" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "RoomLine" (
    "id" TEXT NOT NULL,
    "itineraryId" TEXT NOT NULL,
    "roomType" TEXT NOT NULL,
    "occupancy" TEXT,
    "rooms" INTEGER NOT NULL DEFAULT 1,
    "nights" INTEGER NOT NULL DEFAULT 1,
    "ratePerNight" INTEGER NOT NULL,
    "extraBeds" INTEGER NOT NULL DEFAULT 0,
    "extraBedRate" INTEGER NOT NULL DEFAULT 0,
    "mealPlan" TEXT,
    "mealIncluded" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,

    CONSTRAINT "RoomLine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaxRule" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "minAge" INTEGER NOT NULL,
    "maxAge" INTEGER NOT NULL,
    "chargePercent" INTEGER NOT NULL DEFAULT 100,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "PaxRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "RoomLine_itineraryId_idx" ON "RoomLine"("itineraryId");

-- AddForeignKey
ALTER TABLE "RoomLine" ADD CONSTRAINT "RoomLine_itineraryId_fkey" FOREIGN KEY ("itineraryId") REFERENCES "Itinerary"("id") ON DELETE CASCADE ON UPDATE CASCADE;
