import Link from "next/link";
import { notFound } from "next/navigation";
import { Download } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate, formatINR, humanize, toInputDate } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { recordPaymentAction } from "../../bookings/actions";
import { updateInvoiceStatusAction } from "../actions";

export const metadata = { title: "Invoice" };

export default async function AdminInvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      customer: true,
      booking: { select: { id: true, reference: true } },
      enquiry: { select: { id: true, reference: true } },
      items: { orderBy: { id: "asc" } },
      payments: { orderBy: { paidAt: "desc" } },
    },
  });

  if (!invoice) notFound();

  const paid = invoice.payments
    .filter((payment) => payment.status === "RECEIVED")
    .reduce((sum, payment) => sum + payment.amount, 0);
  const balance = Math.max(0, invoice.total - paid);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <nav className="text-xs text-slate-500">
            <Link href="/admin/invoices" className="hover:text-brand-700">
              Invoices
            </Link>{" "}
            / <span className="text-slate-700">{invoice.number}</span>
          </nav>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{invoice.number}</h1>
            <StatusBadge status={invoice.status} />
            <span className="text-sm text-slate-500">Issued {formatDate(invoice.issueDate)}</span>
          </div>
        </div>
        <Link href={`/documents/invoice/${invoice.id}/pdf`} target="_blank" className="btn-primary">
          <Download size={15} aria-hidden /> Download PDF
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5">
            <div className="flex flex-wrap justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">Bill to</p>
                <p className="mt-1 font-semibold text-slate-900">{invoice.customer?.name ?? "Walk-in customer"}</p>
                <p className="text-sm text-slate-600">{invoice.customer?.email}</p>
                <p className="text-sm text-slate-600">{invoice.customer?.phone}</p>
              </div>
              <div className="text-right text-sm">
                <p className="text-xs text-slate-500">Due date</p>
                <p className="font-medium text-slate-900">{formatDate(invoice.dueDate)}</p>
                {invoice.booking ? (
                  <p className="mt-2 text-xs">
                    Booking{" "}
                    <Link href={`/admin/bookings/${invoice.booking.id}`} className="font-semibold text-brand-700 hover:underline">
                      {invoice.booking.reference}
                    </Link>
                  </p>
                ) : null}
                {invoice.enquiry ? (
                  <p className="text-xs">
                    Enquiry{" "}
                    <Link href={`/admin/enquiries/${invoice.enquiry.id}`} className="font-semibold text-brand-700 hover:underline">
                      {invoice.enquiry.reference}
                    </Link>
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Description</th>
                    <th className="text-right">Qty</th>
                    <th className="text-right">Rate</th>
                    <th className="text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item) => (
                    <tr key={item.id}>
                      <td>{item.description}</td>
                      <td className="text-right">{item.quantity}</td>
                      <td className="text-right">{formatINR(item.rate)}</td>
                      <td className="text-right">{formatINR(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 ml-auto w-full max-w-xs space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span>{formatINR(invoice.subtotal)}</span>
              </div>
              {invoice.taxPercent > 0 ? (
                <div className="flex justify-between">
                  <span className="text-slate-500">GST ({invoice.taxPercent}%)</span>
                  <span>{formatINR(invoice.taxAmount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
                <span>Total</span>
                <span>{formatINR(invoice.total)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Received</span>
                <span>{formatINR(paid)}</span>
              </div>
              <div className="flex justify-between font-semibold text-amber-700">
                <span>Balance</span>
                <span>{formatINR(balance)}</span>
              </div>
            </div>
            {invoice.notes ? (
              <p className="mt-3 text-sm text-slate-600">{invoice.notes}</p>
            ) : null}
          </section>

          <section className="card">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Payments against this invoice</h2>
            </div>
            {invoice.payments.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No payments recorded yet.</p>
            ) : (
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Method</th>
                    <th>Reference</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.payments.map((payment) => (
                    <tr key={payment.id}>
                      <td>{formatDate(payment.paidAt)}</td>
                      <td>{humanize(payment.method)}</td>
                      <td>{payment.reference ?? "—"}</td>
                      <td>{formatINR(payment.amount)}</td>
                      <td>
                        <StatusBadge status={payment.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Record payment</h2>
            <form action={recordPaymentAction} className="mt-3 space-y-2">
              <input type="hidden" name="invoiceId" value={invoice.id} />
              <div>
                <label htmlFor="inv-pay-amount" className="label">Amount (₹)</label>
                <input
                  id="inv-pay-amount"
                  name="amount"
                  type="number"
                  min={1}
                  defaultValue={balance || undefined}
                  className="input"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="inv-pay-method" className="label">Method</label>
                  <select id="inv-pay-method" name="method" className="input">
                    {["UPI", "BANK", "CASH", "CHEQUE", "GATEWAY"].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="inv-pay-date" className="label">Date</label>
                  <input
                    id="inv-pay-date"
                    name="paidAt"
                    type="date"
                    defaultValue={toInputDate(new Date())}
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="inv-pay-ref" className="label">Reference</label>
                <input id="inv-pay-ref" name="reference" className="input" placeholder="UPI / cheque no." />
              </div>
              <button type="submit" className="btn-primary w-full py-2 text-xs">
                Add payment
              </button>
            </form>
          </section>

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Invoice status</h2>
            <form action={updateInvoiceStatusAction} className="mt-3 space-y-2">
              <input type="hidden" name="id" value={invoice.id} />
              <select name="status" defaultValue={invoice.status} className="input">
                {["DRAFT", "SENT", "PARTIAL", "PAID", "OVERDUE", "CANCELLED"].map((value) => (
                  <option key={value} value={value}>
                    {humanize(value)}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn-outline w-full py-2 text-xs">
                Save status
              </button>
            </form>
          </section>
        </aside>
      </div>
    </div>
  );
}
