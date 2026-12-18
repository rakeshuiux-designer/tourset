import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, FileText } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatDate, formatINR, humanize, toInputDate } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import {
  createInvoiceFromBookingAction,
  recordPaymentAction,
  updateBookingStatusAction,
} from "../actions";
import {
  addSupplierAssignmentAction,
  deleteSupplierAssignmentAction,
  deleteSupplierDocumentAction,
  recordSupplierPaymentAction,
  updateSupplierAssignmentAction,
  uploadSupplierDocumentAction,
} from "../supplier-actions";
import { ASSIGNMENT_SERVICE_TYPES, ASSIGNMENT_STATUSES } from "@/lib/assignment";

export const metadata = { title: "Booking" };

export default async function AdminBookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [booking, vendors, currentUser] = await Promise.all([
    prisma.booking.findUnique({
      where: { id },
      include: {
        enquiry: { select: { id: true, reference: true, name: true, phone: true, email: true } },
        customer: { select: { id: true, name: true, email: true } },
        itinerary: { select: { id: true, title: true, versionName: true, totalPrice: true, quotationRef: true } },
        invoices: { orderBy: { issueDate: "desc" } },
        payments: { orderBy: { paidAt: "desc" } },
        supplierAssignments: {
          orderBy: { createdAt: "asc" },
          include: {
            vendor: { select: { id: true, name: true } },
            backupVendor: { select: { id: true, name: true } },
            payments: { orderBy: { paidAt: "desc" } },
            documents: { orderBy: { createdAt: "desc" } },
          },
        },
      },
    }),
    prisma.vendor.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, kind: true },
    }),
    getCurrentUser(),
  ]);

  if (!booking) notFound();
  const isAdmin = currentUser?.role === "ADMIN";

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
            {booking.itinerary?.quotationRef ? ` · Quote ${booking.itinerary.quotationRef}` : ""}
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
              <h2 className="font-semibold text-slate-900">Supplier confirmations</h2>
              <p className="text-xs text-slate-500">
                Hotels, vehicles, guides and operators. Rates and payments are internal.
              </p>
            </div>

            <div className="space-y-4 p-5">
              <form
                action={addSupplierAssignmentAction}
                className="grid gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-5"
              >
                <input type="hidden" name="bookingId" value={booking.id} />
                <div>
                  <label htmlFor="as-service" className="label">Service</label>
                  <select id="as-service" name="serviceType" className="input">
                    {ASSIGNMENT_SERVICE_TYPES.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="as-vendor" className="label">Supplier</label>
                  <select id="as-vendor" name="vendorId" className="input">
                    <option value="">Not assigned</option>
                    {vendors.map((vendor) => (
                      <option key={vendor.id} value={vendor.id}>
                        {vendor.name}
                        {vendor.kind ? ` (${vendor.kind})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="as-backup" className="label">Backup supplier</label>
                  <select id="as-backup" name="backupVendorId" className="input">
                    <option value="">None</option>
                    {vendors.map((vendor) => (
                      <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="as-rate" className="label">Quoted rate (₹)</label>
                  <input id="as-rate" name="quotedRate" type="number" min={0} className="input" />
                </div>
                <div className="flex items-end">
                  <button type="submit" className="btn-primary w-full px-3 py-2 text-xs">Add supplier</button>
                </div>
              </form>

              {booking.supplierAssignments.length === 0 ? (
                <p className="text-sm text-slate-500">No supplier assignments yet.</p>
              ) : (
                booking.supplierAssignments.map((assignment) => (
                  <details key={assignment.id} className="rounded-xl border border-slate-200 p-4">
                    <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-slate-900">
                        {humanize(assignment.serviceType)} · {assignment.vendor?.name ?? "No supplier"}
                      </span>
                      <span className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <StatusBadge status={assignment.status} />
                        <span>
                          Confirmed {formatINR(assignment.confirmedRate)} · Paid {formatINR(assignment.advancePaid)} · Balance{" "}
                          <strong className="text-amber-700">{formatINR(assignment.balance)}</strong>
                        </span>
                      </span>
                    </summary>

                    <div className="mt-4 grid gap-4 lg:grid-cols-2">
                      <form action={updateSupplierAssignmentAction} className="space-y-2 rounded-lg bg-slate-50 p-3 lg:col-span-2">
                        <input type="hidden" name="id" value={assignment.id} />
                        <div className="grid gap-2 sm:grid-cols-3">
                          <div>
                            <label className="label">Status</label>
                            <select name="status" key={assignment.status} defaultValue={assignment.status} className="input">
                              {ASSIGNMENT_STATUSES.map((value) => (
                                <option key={value} value={value}>{humanize(value)}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="label">Supplier reference</label>
                            <input name="reference" defaultValue={assignment.reference ?? ""} className="input" />
                          </div>
                          <div>
                            <label className="label">Confirmed rate (₹)</label>
                            <input name="confirmedRate" type="number" min={0} defaultValue={assignment.confirmedRate} className="input" />
                          </div>
                          <div>
                            <label className="label">Hotel name</label>
                            <input name="hotelName" defaultValue={assignment.hotelName ?? ""} className="input" />
                          </div>
                          <div>
                            <label className="label">Vehicle</label>
                            <input name="vehicleType" defaultValue={assignment.vehicleType ?? ""} className="input" />
                          </div>
                          <div>
                            <label className="label">Pickup details</label>
                            <input name="pickupAt" defaultValue={assignment.pickupAt ?? ""} className="input" />
                          </div>
                          <div>
                            <label className="label">Driver name</label>
                            <input name="driverName" defaultValue={assignment.driverName ?? ""} className="input" />
                          </div>
                          <div>
                            <label className="label">Driver phone</label>
                            <input name="driverPhone" defaultValue={assignment.driverPhone ?? ""} className="input" />
                          </div>
                          <div>
                            <label className="label">Guide name</label>
                            <input name="guideName" defaultValue={assignment.guideName ?? ""} className="input" />
                          </div>
                          <div>
                            <label className="label">Guide phone</label>
                            <input name="guidePhone" defaultValue={assignment.guidePhone ?? ""} className="input" />
                          </div>
                        </div>
                        <div>
                          <label className="label">Notes</label>
                          <input name="notes" defaultValue={assignment.notes ?? ""} className="input" />
                        </div>
                        <fieldset
                          key={`${assignment.releaseHotel}-${assignment.releaseVehicle}-${assignment.releaseDriver}-${assignment.releaseGuide}`}
                          className="rounded-lg border border-slate-200 bg-white p-2"
                        >
                          <legend className="px-1 text-xs font-medium text-slate-600">
                            Release to customer - only ticked information is shown
                          </legend>
                          <div className="flex flex-wrap gap-4 text-sm">
                            {(
                              [
                                ["releaseHotel", "Hotel", assignment.releaseHotel],
                                ["releaseVehicle", "Vehicle", assignment.releaseVehicle],
                                ["releaseDriver", "Driver", assignment.releaseDriver],
                                ["releaseGuide", "Guide", assignment.releaseGuide],
                              ] as const
                            ).map(([name, label, checked]) => (
                              <label key={name} className="flex items-center gap-1.5">
                                <input type="checkbox" name={name} defaultChecked={checked} className="h-4 w-4" /> {label}
                              </label>
                            ))}
                          </div>
                        </fieldset>
                        <div className="flex justify-end">
                          <button type="submit" className="btn-primary px-3 py-2 text-xs">Save assignment</button>
                        </div>
                      </form>

                      <form action={recordSupplierPaymentAction} className="space-y-2 rounded-lg border border-slate-200 p-3">
                        <input type="hidden" name="assignmentId" value={assignment.id} />
                        <p className="text-xs font-semibold uppercase text-slate-500">Record supplier payment</p>
                        <div className="grid grid-cols-2 gap-2">
                          <input name="amount" type="number" min={1} placeholder="Amount ₹" className="input" required />
                          <select name="method" className="input">
                            {["BANK", "UPI", "CASH", "CHEQUE"].map((value) => (
                              <option key={value}>{value}</option>
                            ))}
                          </select>
                          <input name="reference" placeholder="Reference" className="input" />
                          <input name="paidAt" type="date" defaultValue={toInputDate(new Date())} className="input" />
                        </div>
                        <button type="submit" className="btn-outline w-full py-2 text-xs">Add payment</button>
                      </form>

                      <form action={uploadSupplierDocumentAction} className="space-y-2 rounded-lg border border-slate-200 p-3">
                        <input type="hidden" name="assignmentId" value={assignment.id} />
                        <p className="text-xs font-semibold uppercase text-slate-500">Upload confirmation / voucher</p>
                        <select name="documentType" className="input">
                          {["CONFIRMATION", "VOUCHER", "QUOTATION", "INVOICE", "OTHER"].map((value) => (
                            <option key={value}>{value}</option>
                          ))}
                        </select>
                        <input
                          name="document"
                          type="file"
                          accept="application/pdf,image/jpeg,image/png,image/webp"
                          className="input"
                          required
                        />
                        <button type="submit" className="btn-outline w-full py-2 text-xs">Upload (private)</button>
                      </form>

                      <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">Documents</p>
                          <ul className="mt-1 space-y-1 text-sm">
                            {assignment.documents.length === 0 ? (
                              <li className="text-slate-500">None.</li>
                            ) : (
                              assignment.documents.map((document) => (
                                <li key={document.id} className="flex items-center justify-between gap-2 rounded border border-slate-200 px-2 py-1">
                                  <a
                                    href={`/admin/documents/${document.id}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-brand-700 hover:underline"
                                  >
                                    {document.fileName}
                                  </a>
                                  {isAdmin ? (
                                    <form action={deleteSupplierDocumentAction}>
                                      <input type="hidden" name="id" value={document.id} />
                                      <input type="hidden" name="bookingId" value={booking.id} />
                                      <button type="submit" className="text-xs text-red-600">Delete</button>
                                    </form>
                                  ) : null}
                                </li>
                              ))
                            )}
                          </ul>
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase text-slate-500">Supplier payments</p>
                          <ul className="mt-1 space-y-1 text-sm">
                            {assignment.payments.length === 0 ? (
                              <li className="text-slate-500">None.</li>
                            ) : (
                              assignment.payments.map((payment) => (
                                <li key={payment.id} className="flex justify-between rounded border border-slate-200 px-2 py-1">
                                  <span>{formatDate(payment.paidAt)} · {humanize(payment.method)}</span>
                                  <span className="font-medium">{formatINR(payment.amount)}</span>
                                </li>
                              ))
                            )}
                          </ul>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 lg:col-span-2">
                        <span>
                          Backup supplier: {assignment.backupVendor?.name ?? "None"}
                          {assignment.releasedAt ? ` · Released ${formatDate(assignment.releasedAt)}` : ""}
                        </span>
                        {isAdmin ? (
                          <form action={deleteSupplierAssignmentAction}>
                            <input type="hidden" name="id" value={assignment.id} />
                            <input type="hidden" name="bookingId" value={booking.id} />
                            <button type="submit" className="btn-ghost px-2 py-1 text-red-600">Delete assignment</button>
                          </form>
                        ) : null}
                      </div>
                    </div>
                  </details>
                ))
              )}
            </div>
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
