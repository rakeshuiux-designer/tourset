"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, requireStaff } from "@/lib/auth";
import { readDocumentFile } from "@/lib/storage";
import { ASSIGNMENT_STATUSES } from "@/lib/assignment";

const SERVICE_TYPES = ["HOTEL", "VEHICLE", "GUIDE", "OPERATOR", "OTHER"];
const CONFIRMED_STATUSES = ["BOOKING_CONFIRMED", "VOUCHER_RECEIVED", "PAYMENT_COMPLETED"];
const DOCUMENT_TYPES = ["CONFIRMATION", "VOUCHER", "QUOTATION", "INVOICE", "OTHER"];

function toInt(value: FormDataEntryValue | null) {
  const number = Math.round(Number(value));
  return Number.isFinite(number) ? number : 0;
}

function text(value: FormDataEntryValue | null) {
  const trimmed = String(value ?? "").trim();
  return trimmed ? trimmed : null;
}

export async function addSupplierAssignmentAction(formData: FormData) {
  await requireStaff();
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!bookingId) return;

  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, select: { id: true } });
  if (!booking) return;

  const requested = String(formData.get("serviceType") ?? "HOTEL");
  const serviceType = SERVICE_TYPES.includes(requested) ? requested : "OTHER";
  const vendorId = text(formData.get("vendorId"));
  const backupVendorId = text(formData.get("backupVendorId"));

  await prisma.supplierAssignment.create({
    data: {
      bookingId,
      serviceType,
      vendorId,
      backupVendorId: backupVendorId && backupVendorId !== vendorId ? backupVendorId : null,
      quotedRate: Math.max(0, toInt(formData.get("quotedRate"))),
      notes: text(formData.get("notes")),
    },
  });

  revalidatePath(`/admin/bookings/${bookingId}`);
}

export async function updateSupplierAssignmentAction(formData: FormData) {
  const user = await requireStaff();
  const id = String(formData.get("id") ?? "");
  const assignment = id ? await prisma.supplierAssignment.findUnique({ where: { id } }) : null;
  if (!assignment) return;

  const requestedStatus = String(formData.get("status") ?? assignment.status);
  const status = ASSIGNMENT_STATUSES.includes(requestedStatus as (typeof ASSIGNMENT_STATUSES)[number])
    ? requestedStatus
    : assignment.status;
  const confirmedRate = Math.max(0, toInt(formData.get("confirmedRate")));

  const releaseHotel = formData.get("releaseHotel") === "on";
  const releaseVehicle = formData.get("releaseVehicle") === "on";
  const releaseDriver = formData.get("releaseDriver") === "on";
  const releaseGuide = formData.get("releaseGuide") === "on";
  const anyRelease = releaseHotel || releaseVehicle || releaseDriver || releaseGuide;

  await prisma.supplierAssignment.update({
    where: { id },
    data: {
      status,
      reference: text(formData.get("reference")),
      confirmedRate,
      balance: Math.max(0, confirmedRate - assignment.advancePaid),
      hotelName: text(formData.get("hotelName")),
      vehicleType: text(formData.get("vehicleType")),
      driverName: text(formData.get("driverName")),
      driverPhone: text(formData.get("driverPhone")),
      guideName: text(formData.get("guideName")),
      guidePhone: text(formData.get("guidePhone")),
      pickupAt: text(formData.get("pickupAt")),
      notes: text(formData.get("notes")),
      confirmedAt: CONFIRMED_STATUSES.includes(status)
        ? (assignment.confirmedAt ?? new Date())
        : assignment.confirmedAt,
      releaseHotel,
      releaseVehicle,
      releaseDriver,
      releaseGuide,
      releasedAt: anyRelease ? (assignment.releasedAt ?? new Date()) : null,
      releasedById: anyRelease ? user.id : null,
    },
  });

  revalidatePath(`/admin/bookings/${assignment.bookingId}`);
}

export async function recordSupplierPaymentAction(formData: FormData) {
  const user = await requireStaff();
  const assignmentId = String(formData.get("assignmentId") ?? "");
  const amount = Math.max(0, toInt(formData.get("amount")));
  if (!assignmentId || amount <= 0) return;

  const assignment = await prisma.supplierAssignment.findUnique({ where: { id: assignmentId } });
  if (!assignment) return;

  const paidAtRaw = String(formData.get("paidAt") ?? "");
  const paidAt = paidAtRaw ? new Date(paidAtRaw) : new Date();
  const method = ["UPI", "BANK", "CASH", "CHEQUE"].includes(String(formData.get("method")))
    ? String(formData.get("method"))
    : "BANK";

  await prisma.$transaction([
    prisma.supplierPayment.create({
      data: {
        assignmentId,
        amount,
        method,
        reference: text(formData.get("reference")),
        notes: text(formData.get("notes")),
        paidAt: Number.isNaN(paidAt.getTime()) ? new Date() : paidAt,
        recordedById: user.id,
      },
    }),
    prisma.supplierAssignment.update({
      where: { id: assignmentId },
      data: {
        advancePaid: { increment: amount },
        balance: Math.max(0, assignment.confirmedRate - (assignment.advancePaid + amount)),
      },
    }),
  ]);

  revalidatePath(`/admin/bookings/${assignment.bookingId}`);
}

export async function uploadSupplierDocumentAction(formData: FormData) {
  const user = await requireStaff();
  const assignmentId = String(formData.get("assignmentId") ?? "");
  const file = formData.get("document");
  if (!assignmentId || !(file instanceof File) || file.size === 0) return;

  const assignment = await prisma.supplierAssignment.findUnique({
    where: { id: assignmentId },
    select: { id: true, bookingId: true, vendorId: true },
  });
  if (!assignment) return;

  const type = String(formData.get("documentType") ?? "CONFIRMATION");
  let stored: { data: Uint8Array<ArrayBuffer>; contentType: string };
  try {
    stored = await readDocumentFile(file);
  } catch {
    return;
  }

  await prisma.supplierDocument.create({
    data: {
      supplierAssignmentId: assignmentId,
      vendorId: assignment.vendorId,
      type: DOCUMENT_TYPES.includes(type) ? type : "OTHER",
      fileName: file.name,
      contentType: stored.contentType,
      content: stored.data,
      uploadedById: user.id,
    },
  });

  revalidatePath(`/admin/bookings/${assignment.bookingId}`);
}

export async function deleteSupplierDocumentAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!id) return;

  await prisma.supplierDocument.deleteMany({ where: { id } });
  if (bookingId) revalidatePath(`/admin/bookings/${bookingId}`);
}

export async function deleteSupplierAssignmentAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const bookingId = String(formData.get("bookingId") ?? "");
  if (!id) return;

  await prisma.supplierAssignment.deleteMany({ where: { id } });
  if (bookingId) revalidatePath(`/admin/bookings/${bookingId}`);
}
