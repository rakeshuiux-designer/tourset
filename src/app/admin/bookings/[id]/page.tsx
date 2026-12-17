import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, FileText } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate, formatINR, humanize, toInputDate } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import {
  createInvoiceFromBookingAction,
  recordPaymentAction,
  updateBookingStatusAction,
} from "../actions";

export const metadata = { title: "Booking" };

export default async function AdminBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      enquiry: { select: { id: true, reference: true, name: true, phone: true, email: true } },
      customer: { select: { id: true, name: true, email: true } },
      itinerary: { select: { id: true, title: true, versionName: true, totalPrice: true } },
      invoices: { orderBy: { issueDate: "desc" } },
      payments: { orderBy: { paidAt: "desc" } },
    },
  });

  if (!booking) notFound();

  const paid = booking.payments
    .filter((payment) => payment.status === "RECEIVED")
    .reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <div className="space-y-6">
      <div>
        <nav className="text-xs text-slate-500">
          <Link href="/admin/bookings" className="hover:text-brand-700">
            Bookings
          </Link>{" "}
          / <span className="text-slate-700">{booking.reference}</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">{booking.reference}</h1>
          <StatusBadge status={booking.status} />
          <span className="text-sm text-slate-500">
            Travel {formatDate(booking.travelDate)}
            {booking.returnDate ? ` – ${formatDate(booking.returnDate)}` : ""}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Trip summary</h2>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Itinerary</dt>
                <dd className="font-medium text-slate-900">
                  {booking.itinerary ? (
                    <Link
                      href={`/admin/enquiries/${booking.enquiryId}/itineraries/${booking.itinerary.id}`}
                      className="text-brand-700 hover:underline"
                    >
                      {booking.itinerary.title}
                    </Link>
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Enquiry</dt>
                <dd className="font-medium text-slate-900">
                  {booking.enquiry ? (
                    <Link href={`/admin/enquiries/${booking.enquiry.id}`} className="text-brand-700 hover:underline">
                      {booking.enquiry.reference}
                    </Link>
                  ) : (
                    "Direct booking"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Travellers</dt>
                <dd className="font-medium text-slate-900">
                  {booking.paxAdults} adults, {booking.paxChildren} children
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Booked on</dt>
                <dd className="font-medium text-slate-900">{formatDate(booking.bookedAt)}</dd>
              </div>
            </dl>
            <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Total</p>
                <p className="text-lg font-bold text-slate-900">{formatINR(booking.totalAmount)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Paid</p>
                <p className="text-lg font-bold text-emerald-700">{formatINR(paid)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Balance</p>
                <p className="text-lg font-bold text-amber-700">{formatINR(booking.balanceAmount)}</p>
              </div>
            </div>
            {booking.notes ? (
              <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{booking.notes}</p>
            ) : null}
          </section>

          <section className="card">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Invoices</h2>
            </div>
            {booking.invoices.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">
                No invoice yet. Create one from the panel on the right.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Invoice</th>
                      <th>Issued</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {booking.invoices.map((invoice) => (
                      <tr key={invoice.id}>
                        <td className="font-medium text-slate-900">{invoice.number}</td>
                        <td>{formatDate(invoice.issueDate)}</td>
                        <td>{formatINR(invoice.total)}</td>
                        <td>
                          <StatusBadge status={invoice.status} />
                        </td>
                        <td className="text-right">
                          <Link
                            href={`/admin/invoices/${invoice.id}`}
                            className="text-sm font-semibold text-brand-700 hover:underline"
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Payments</h2>
            </div>
            {booking.payments.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No payments recorded.</p>
            ) : (
              <div className="overflow-x-auto">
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
                    {booking.payments.map((payment) => (
                      <tr key={payment.id}>
                        <td>{formatDate(payment.paidAt)}</td>
                        <td>{humanize(payment.method)}</td>
                        <td>{payment.reference ?? "—"}</td>
                        <td className="font-medium">{formatINR(payment.amount)}</td>
                        <td>
                          <StatusBadge status={payment.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Customer</h2>
            <p className="mt-2 text-sm font-medium text-slate-900">
              {booking.customer?.name ?? booking.enquiry?.name ?? "Guest"}
            </p>
            <p className="text-sm text-slate-600">{booking.enquiry?.phone}</p>
            <p className="text-sm text-slate-600">{booking.customer?.email ?? booking.enquiry?.email}</p>
            {booking.customer ? (
              <Link
                href={`/admin/customers/${booking.customer.id}`}
                className="mt-2 inline-block text-xs font-semibold text-brand-700 hover:underline"
              >
                Open customer profile
              </Link>
            ) : null}
          </section>

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Update status</h2>
            <form action={updateBookingStatusAction} className="mt-3 space-y-2">
              <input type="hidden" name="id" value={booking.id} />
              <select name="status" defaultValue={booking.status} className="input">
                {["CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"].map((value) => (
                  <option key={value} value={value}>
                    {humanize(value)}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn-primary w-full py-2 text-xs">
                Save status
              </button>
            </form>
          </section>

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Record payment</h2>
            <form action={recordPaymentAction} className="mt-3 space-y-2">
              <input type="hidden" name="bookingId" value={booking.id} />
              <div>
                <label htmlFor="pay-amount" className="label">Amount (₹)</label>
                <input
                  id="pay-amount"
                  name="amount"
                  type="number"
                  min={1}
                  defaultValue={booking.balanceAmount || undefined}
                  className="input"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="pay-method" className="label">Method</label>
                  <select id="pay-method" name="method" className="input">
                    {["UPI", "BANK", "CASH", "CHEQUE", "GATEWAY"].map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="pay-date" className="label">Date</label>
                  <input
                    id="pay-date"
                    name="paidAt"
                    type="date"
                    defaultValue={toInputDate(new Date())}
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="pay-ref" className="label">Reference</label>
                <input id="pay-ref" name="reference" className="input" placeholder="UPI / cheque no." />
              </div>
              <button type="submit" className="btn-primary w-full py-2 text-xs">
                Add payment
              </button>
            </form>
          </section>

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Create invoice</h2>
            <form action={createInvoiceFromBookingAction} className="mt-3 space-y-2">
              <input type="hidden" name="bookingId" value={booking.id} />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="inv-tax" className="label">GST %</label>
                  <input id="inv-tax" name="taxPercent" type="number" min={0} max={50} defaultValue={5} className="input" />
                </div>
                <div>
                  <label htmlFor="inv-due" className="label">Due date</label>
                  <input id="inv-due" name="dueDate" type="date" className="input" />
                </div>
              </div>
              <div>
                <label htmlFor="inv-notes" className="label">Notes</label>
                <input id="inv-notes" name="notes" className="input" placeholder="50% advance due" />
              </div>
              <button type="submit" className="btn-outline w-full py-2 text-xs">
                <FileText size={14} aria-hidden /> Generate invoice
              </button>
            </form>
            <p className="mt-2 text-xs text-slate-500">
              Invoice is based on the booking total ({formatINR(booking.totalAmount)}).
            </p>
          </section>

          {booking.itinerary ? (
            <Link
              href={`/admin/enquiries/${booking.enquiryId}/itineraries/${booking.itinerary.id}/pdf`}
              target="_blank"
              className="btn-outline w-full"
            >
              <Download size={15} aria-hidden /> Itinerary PDF
            </Link>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
