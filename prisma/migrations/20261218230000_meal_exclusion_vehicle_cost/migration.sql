-- AlterTable
ALTER TABLE "Itinerary" ADD COLUMN     "vehicleCount" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "vehicleRate" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "ItineraryItem" ADD COLUMN     "coveredByRoom" BOOLEAN NOT NULL DEFAULT false;
