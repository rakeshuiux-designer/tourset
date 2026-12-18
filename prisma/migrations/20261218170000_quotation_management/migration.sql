-- AlterTable
ALTER TABLE "Itinerary" ADD COLUMN     "counterofferAmount" INTEGER,
ADD COLUMN     "customerComment" TEXT,
ADD COLUMN     "customerStatus" TEXT NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "respondedAt" TIMESTAMP(3),
ADD COLUMN     "sentAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "QuotationVersion" (
    "id" TEXT NOT NULL,
    "itineraryId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "sellingPrice" INTEGER NOT NULL,
    "snapshot" TEXT NOT NULL,
    "note" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuotationVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuotationMessage" (
    "id" TEXT NOT NULL,
    "itineraryId" TEXT NOT NULL,
    "authorId" TEXT,
    "authorRole" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "offeredAmount" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuotationMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "QuotationVersion_itineraryId_idx" ON "QuotationVersion"("itineraryId");

-- CreateIndex
CREATE UNIQUE INDEX "QuotationVersion_itineraryId_version_key" ON "QuotationVersion"("itineraryId", "version");

-- CreateIndex
CREATE INDEX "QuotationMessage_itineraryId_idx" ON "QuotationMessage"("itineraryId");

-- AddForeignKey
ALTER TABLE "QuotationVersion" ADD CONSTRAINT "QuotationVersion_itineraryId_fkey" FOREIGN KEY ("itineraryId") REFERENCES "Itinerary"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuotationMessage" ADD CONSTRAINT "QuotationMessage_itineraryId_fkey" FOREIGN KEY ("itineraryId") REFERENCES "Itinerary"("id") ON DELETE CASCADE ON UPDATE CASCADE;
