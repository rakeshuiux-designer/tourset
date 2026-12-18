-- AlterTable
ALTER TABLE "SupplierDocument" ADD COLUMN     "supplierAssignmentId" TEXT;

-- CreateTable
CREATE TABLE "SupplierAssignment" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "vendorId" TEXT,
    "backupVendorId" TEXT,
    "serviceType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'AVAILABILITY_REQUESTED',
    "reference" TEXT,
    "quotedRate" INTEGER NOT NULL DEFAULT 0,
    "confirmedRate" INTEGER NOT NULL DEFAULT 0,
    "advancePaid" INTEGER NOT NULL DEFAULT 0,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "confirmedAt" TIMESTAMP(3),
    "notes" TEXT,
    "hotelName" TEXT,
    "vehicleType" TEXT,
    "driverName" TEXT,
    "driverPhone" TEXT,
    "guideName" TEXT,
    "guidePhone" TEXT,
    "pickupAt" TEXT,
    "releaseHotel" BOOLEAN NOT NULL DEFAULT false,
    "releaseVehicle" BOOLEAN NOT NULL DEFAULT false,
    "releaseDriver" BOOLEAN NOT NULL DEFAULT false,
    "releaseGuide" BOOLEAN NOT NULL DEFAULT false,
    "releasedAt" TIMESTAMP(3),
    "releasedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierPayment" (
    "id" TEXT NOT NULL,
    "assignmentId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'BANK',
    "reference" TEXT,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "recordedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierPayment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "SupplierAssignment_bookingId_idx" ON "SupplierAssignment"("bookingId");

-- CreateIndex
CREATE INDEX "SupplierAssignment_vendorId_idx" ON "SupplierAssignment"("vendorId");

-- CreateIndex
CREATE INDEX "SupplierPayment_assignmentId_idx" ON "SupplierPayment"("assignmentId");

-- CreateIndex
CREATE INDEX "SupplierDocument_supplierAssignmentId_idx" ON "SupplierDocument"("supplierAssignmentId");

-- AddForeignKey
ALTER TABLE "SupplierDocument" ADD CONSTRAINT "SupplierDocument_supplierAssignmentId_fkey" FOREIGN KEY ("supplierAssignmentId") REFERENCES "SupplierAssignment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierAssignment" ADD CONSTRAINT "SupplierAssignment_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierAssignment" ADD CONSTRAINT "SupplierAssignment_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierAssignment" ADD CONSTRAINT "SupplierAssignment_backupVendorId_fkey" FOREIGN KEY ("backupVendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierPayment" ADD CONSTRAINT "SupplierPayment_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "SupplierAssignment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
