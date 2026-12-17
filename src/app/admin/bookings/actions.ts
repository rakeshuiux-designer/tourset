"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { nextReference } from "@/lib/counter";
import { getSettings } from "@/lib/settings";

const BOOKING_STATUSES = ["CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];
const PAYMENT_METHODS = ["UPI", "BANK", "CASH", "CHEQUE", "GATEWAY"];

function toDate(value: FormDataEntryValue | null) {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

function toAmount(value: FormDataEntryValue | null) {
  const amount = Math.round(Number(value));
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}

export async function createBookingAction(formData: FormData) {
  await requireStaff();

  const itineraryId = String(formData.get("itineraryId") ?? "");
  const itinerary = await prisma.itinerary.findUnique({
    where: { id: itineraryId },
    include: { enquiry: true, booking: true },
  });
  if (!itinerary) redirect("/admin/enquiries");
  if (itinerary.booking) redirect(`/admin/bookings/${itinerary.booking.id}`);

  const travelDate = toDate(formData.get("travelDate")) ?? itinerary.enquiry.travelDate;
  if (!travelDate) {
    redirect(`/admin/enquiries/${itinerary.enquiryId}?error=Travel+date+is+required`);
  }

  const totalAmount = toAmount(formData.get("totalAmount")) ?? itinerary.totalPrice;
  const advanceAmount = toAmount(formData.get("advanceAmount")) ?? 0;
  const reference = await nextReference("BKG");

  const booking = await prisma.booking.create({
    data: {
      reference,
      enquiryId: itinerary.enquiryId,
      customerId: itinerary.enquiry.customerId,
      itineraryId: itinerary.id,
      status: "CONFIRMED",
      travelDate,
      returnDate: toDate(formData.get("returnDate")),
      paxAdults: itinerary.enquiry.adults,
      paxChildren: itinerary.enquiry.children,
      totalAmount,
      advanceAmount,
      balanceAmount: Math.max(0, totalAmount - advanceAmount),
      notes: String(formData.get("notes") ?? "") || null,
    },
  });

  await prisma.$transaction([
    prisma.enquiry.update({ where: { id: itinerary.enquiryId }, data: { status: "WON" } }),
    prisma.itinerary.update({ where: { id: itinerary.id }, data: { status: "ACCEPTED", isFinal: true } }),
  ]);

  if (advanceAmount > 0) {
    await recordPaymentInternal({
      bookingId: booking.id,
      customerId: booking.customerId,
      amount: advanceAmount,
      method: "UPI",
      reference: "Advance at booking",
    });
  }

  revalidatePath("/admin/bookings");
  revalidatePath(`/admin/enquiries/${itinerary.enquiryId}`);
  redirect(`/admin/bookings/${booking.id}`);
}

export async function updateBookingStatusAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !BOOKING_STATUSES.includes(status)) return;

  await prisma.booking.update({ where: { id }, data: { status } });
  revalidatePath(`/admin/bookings/${id}`);
  revalidatePath("/admin/bookings");
}

export async function createInvoiceFromBookingAction(formData: FormData) {
  await requireStaff();
  const bookingId = String(formData.get("bookingId") ?? "");
  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) return;

  const settings = await getSettings();
  const number = await nextReference(settings.invoice_prefix || "INV");
  const subtotal = booking.totalAmount;
  const taxPercent = Math.min(50, Math.max(0, Number(formData.get("taxPercent")) || 0));
  const taxAmount = Math.round((subtotal * taxPercent) / 100);
  const total = subtotal + taxAmount;
  const dueDate = toDate(formData.get("dueDate"));

  const invoice = await prisma.invoice.create({
    data: {
      number,
      customerId: booking.customerId,
      bookingId: booking.id,
      enquiryId: booking.enquiryId,
      status: "SENT",
      dueDate,
      subtotal,
      taxPercent,
      taxAmount,
      total,
      notes: String(formData.get("notes") ?? "") || null,
      items: {
        create: [
          {
            description: `Tour package – ${booking.reference}`,
            quantity: 1,
            rate: subtotal,
            amount: subtotal,
          },
        ],
      },
    },
  });

  revalidatePath("/admin/invoices");
  revalidatePath(`/admin/bookings/${bookingId}`);
  redirect(`/admin/invoices/${invoice.id}`);
}

async function recordPaymentInternal(input: {
  invoiceId?: string | null;
  bookingId?: string | null;
  customerId?: string | null;
  amount: number;
  method: string;
  reference?: string | null;
  paidAt?: Date;
  notes?: string | null;
  recordedById?: string | null;
}) {
  const payment = await prisma.payment.create({
    data: {
      invoiceId: input.invoiceId || null,
      bookingId: input.bookingId || null,
      customerId: input.customerId || null,
      amount: input.amount,
      method: input.method,
      reference: input.reference || null,
      paidAt: input.paidAt ?? new Date(),
      notes: input.notes || null,
      recordedById: input.recordedById || null,
      status: "RECEIVED",
    },
  });

  if (input.invoiceId) {
    const invoice = await prisma.invoice.findUnique({ where: { id: input.invoiceId } });
    if (invoice) {
      const paid = await prisma.payment.aggregate({
        _sum: { amount: true },
        where: { invoiceId: invoice.id, status: "RECEIVED" },
      });
      const paidTotal = paid._sum.amount ?? 0;
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          status:
            paidTotal >= invoice.total ? "PAID" : paidTotal > 0 ? "PARTIAL" : invoice.status,
        },
      });
    }
  }

  if (input.bookingId) {
    const booking = await prisma.booking.findUnique({ where: { id: input.bookingId } });
    if (booking) {
      const paid = await prisma.payment.aggregate({
        _sum: { amount: true },
        where: { bookingId: booking.id, status: "RECEIVED" },
      });
      const paidTotal = paid._sum.amount ?? 0;
      await prisma.booking.update({
        where: { id: booking.id },
        data: {
          advanceAmount: paidTotal,
          balanceAmount: Math.max(0, booking.totalAmount - paidTotal),
        },
      });
    }
  }

  return payment;
}

export async function recordPaymentAction(formData: FormData) {
  const user = await requireStaff();
  const amount = toAmount(formData.get("amount"));
  if (!amount || amount <= 0) return;

  const invoiceId = String(formData.get("invoiceId") ?? "") || null;
  const bookingId = String(formData.get("bookingId") ?? "") || null;
  const method = String(formData.get("method") ?? "UPI");
  if (!PAYMENT_METHODS.includes(method)) return;

  let customerId: string | null = null;
  let effectiveBookingId = bookingId;
  if (invoiceId) {
    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    customerId = invoice?.customerId ?? null;
    effectiveBookingId = invoice?.bookingId ?? bookingId;
  } else if (bookingId) {
    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    customerId = booking?.customerId ?? null;
  }

  await recordPaymentInternal({
    invoiceId,
    bookingId: effectiveBookingId,
    customerId,
    amount,
    method,
    reference: String(formData.get("reference") ?? "") || null,
    paidAt: toDate(formData.get("paidAt")) ?? new Date(),
    notes: String(formData.get("notes") ?? "") || null,
    recordedById: user.id,
  });

  revalidatePath("/admin/payments");
  if (invoiceId) revalidatePath(`/admin/invoices/${invoiceId}`);
  if (bookingId) revalidatePath(`/admin/bookings/${bookingId}`);
  revalidatePath("/account");
}
