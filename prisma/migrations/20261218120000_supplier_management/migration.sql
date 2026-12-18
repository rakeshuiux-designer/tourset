-- AlterTable
ALTER TABLE "ItineraryItem" ADD COLUMN     "supplierRateId" TEXT,
ADD COLUMN     "vendorId" TEXT;

-- AlterTable
ALTER TABLE "Vendor" ADD COLUMN     "cancellationTerms" TEXT,
ADD COLUMN     "gstin" TEXT,
ADD COLUMN     "kind" TEXT,
ADD COLUMN     "operatingCities" TEXT,
ADD COLUMN     "operatingStates" TEXT,
ADD COLUMN     "paymentTerms" TEXT,
ADD COLUMN     "rating" INTEGER,
ADD COLUMN     "whatsapp" TEXT;

-- CreateTable
CREATE TABLE "SupplierRate" (
    "id" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "serviceType" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "destination" TEXT,
    "category" TEXT,
    "unit" TEXT NOT NULL DEFAULT 'PER_PERSON',
    "rate" INTEGER NOT NULL,
    "season" TEXT,
    "validFrom" TIMESTAMP(3),
    "validTo" TIMESTAMP(3),
    "roomCategory" TEXT,
    "occupancy" TEXT,
    "extraBedRate" INTEGER,
    "childRate" INTEGER,
    "mealIncluded" BOOLEAN NOT NULL DEFAULT false,
    "capacity" INTEGER,
    "ac" BOOLEAN NOT NULL DEFAULT true,
    "perKmRate" INTEGER,
    "driverAllowance" INTEGER,
    "tollParking" INTEGER,
    "minKm" INTEGER,
    "extraKmRate" INTEGER,
    "inclusions" TEXT,
    "notes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierRate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierQuotation" (
    "id" TEXT NOT NULL,
    "reference" TEXT,
    "vendorId" TEXT NOT NULL,
    "enquiryId" TEXT,
    "itineraryId" TEXT,
    "totalAmount" INTEGER NOT NULL,
    "validUntil" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "notes" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierQuotation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierQuotationItem" (
    "id" TEXT NOT NULL,
    "quotationId" TEXT NOT NULL,
    "serviceType" TEXT,
    "description" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "rate" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,

    CONSTRAINT "SupplierQuotationItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierDocument" (
    "id" TEXT NOT NULL,
    "vendorId" TEXT,
    "supplierQuotationId" TEXT,
    "bookingId" TEXT,
    "type" TEXT NOT NULL DEFAULT 'OTHER',
    "fileName" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "notes" TEXT,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierDocument_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SupplierRate_vendorId_idx" ON "SupplierRate"("vendorId");

-- CreateIndex
CREATE INDEX "SupplierRate_serviceType_idx" ON "SupplierRate"("serviceType");

-- CreateIndex
CREATE INDEX "SupplierQuotation_vendorId_idx" ON "SupplierQuotation"("vendorId");

-- CreateIndex
CREATE INDEX "SupplierQuotation_enquiryId_idx" ON "SupplierQuotation"("enquiryId");

-- CreateIndex
CREATE INDEX "SupplierQuotation_itineraryId_idx" ON "SupplierQuotation"("itineraryId");

-- CreateIndex
CREATE INDEX "SupplierQuotationItem_quotationId_idx" ON "SupplierQuotationItem"("quotationId");

-- CreateIndex
CREATE INDEX "SupplierDocument_vendorId_idx" ON "SupplierDocument"("vendorId");

-- CreateIndex
CREATE INDEX "SupplierDocument_supplierQuotationId_idx" ON "SupplierDocument"("supplierQuotationId");

-- CreateIndex
CREATE INDEX "SupplierDocument_bookingId_idx" ON "SupplierDocument"("bookingId");

-- CreateIndex
CREATE INDEX "ItineraryItem_vendorId_idx" ON "ItineraryItem"("vendorId");

-- CreateIndex
CREATE INDEX "ItineraryItem_supplierRateId_idx" ON "ItineraryItem"("supplierRateId");

-- CreateIndex
CREATE INDEX "Vendor_kind_idx" ON "Vendor"("kind");

-- AddForeignKey
ALTER TABLE "ItineraryItem" ADD CONSTRAINT "ItineraryItem_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItineraryItem" ADD CONSTRAINT "ItineraryItem_supplierRateId_fkey" FOREIGN KEY ("supplierRateId") REFERENCES "SupplierRate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierRate" ADD CONSTRAINT "SupplierRate_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierQuotation" ADD CONSTRAINT "SupplierQuotation_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierQuotation" ADD CONSTRAINT "SupplierQuotation_enquiryId_fkey" FOREIGN KEY ("enquiryId") REFERENCES "Enquiry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierQuotation" ADD CONSTRAINT "SupplierQuotation_itineraryId_fkey" FOREIGN KEY ("itineraryId") REFERENCES "Itinerary"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierQuotationItem" ADD CONSTRAINT "SupplierQuotationItem_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES "SupplierQuotation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierDocument" ADD CONSTRAINT "SupplierDocument_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierDocument" ADD CONSTRAINT "SupplierDocument_supplierQuotationId_fkey" FOREIGN KEY ("supplierQuotationId") REFERENCES "SupplierQuotation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierDocument" ADD CONSTRAINT "SupplierDocument_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;
