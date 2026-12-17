import React from "react";
import { redirect } from "next/navigation";
import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { getCurrentUser, isStaffRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { InvoiceDocument } from "@/lib/pdf/invoice-document";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/documents/invoice/${id}/pdf`)}`);

  const [invoice, settings] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id },
      include: {
        customer: true,
        booking: { select: { reference: true } },
        enquiry: { select: { reference: true } },
        items: { orderBy: { id: "asc" } },
        payments: { where: { status: "RECEIVED" } },
      },
    }),
    getSettings(),
  ]);

  if (!invoice) return new Response("Invoice not found", { status: 404 });

  const isOwner = invoice.customerId !== null && invoice.customerId === user.id;
  if (!isStaffRole(user.role) && !isOwner) {
    return new Response("Forbidden", { status: 403 });
  }

  const paid = invoice.payments.reduce((sum, payment) => sum + payment.amount, 0);
  const balance = Math.max(0, invoice.total - paid);

  let upiQr: string | null = null;
  if (settings.upi_id) {
    const upiUri = `upi://pay?pa=${encodeURIComponent(settings.upi_id)}&pn=${encodeURIComponent(
      settings.company_name,
    )}${balance > 0 ? `&am=${balance}` : ""}&cu=INR`;
    upiQr = await QRCode.toDataURL(upiUri, { margin: 1, width: 240 });
  }

  const buffer = await renderToBuffer(
    React.createElement(InvoiceDocument, {
      company: {
        name: settings.company_name,
        address: settings.address,
        phone: settings.phone,
        email: settings.email,
        gstin: settings.gstin,
        bankName: settings.bank_name,
        bankAccountName: settings.bank_account_name,
        bankAccountNumber: settings.bank_account_number,
        bankIfsc: settings.bank_ifsc,
        upiId: settings.upi_id,
      },
      customer: {
        name: invoice.customer?.name ?? "Customer",
        email: invoice.customer?.email,
        phone: invoice.customer?.phone,
      },
      meta: {
        number: invoice.number,
        status: invoice.status,
        issueDate: invoice.issueDate.toISOString(),
        dueDate: invoice.dueDate?.toISOString() ?? null,
        bookingReference: invoice.booking?.reference ?? null,
        enquiryReference: invoice.enquiry?.reference ?? null,
      },
      items: invoice.items.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        amount: item.amount,
      })),
      subtotal: invoice.subtotal,
      taxPercent: invoice.taxPercent,
      taxAmount: invoice.taxAmount,
      total: invoice.total,
      paid,
      notes: invoice.notes,
      terms: settings.terms,
      upiQr,
    }) as unknown as React.ReactElement<DocumentProps>,
  );

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${invoice.number}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
