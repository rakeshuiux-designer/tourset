import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText, Plus, Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate, formatDateTime, formatINR, humanize } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import {
  createItineraryAction,
  updateEnquiryStatusAction,
} from "../actions";
import { ENQUIRY_STATUSES } from "@/lib/enquiry";

export const metadata = { title: "Enquiry" };

export default async function AdminEnquiryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const enquiry = await prisma.enquiry.findUnique({
    where: { id },
    include: {
      package: { select: { title: true, slug: true } },
      customer: { select: { id: true, name: true, email: true } },
      assignedTo: { select: { name: true } },
      itineraries: {
        orderBy: { createdAt: "desc" },
        include: {
          _count: { select: { days: true, items: true } },
          booking: { select: { id: true, reference: true } },
        },
      },
      bookings: { orderBy: { createdAt: "desc" } },
      invoices: { orderBy: { issueDate: "desc" } },
    },
  });

  if (!enquiry) notFound();

  return (
    <div className="space-y-6">
      <div>
        <nav className="text-xs text-slate-500">
          <Link href="/admin/enquiries" className="hover:text-brand-700">
            Enquiries
          </Link>{" "}
          / <span className="text-slate-700">{enquiry.reference}</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">{enquiry.name}</h1>
          <StatusBadge status={enquiry.status} />
          <span className="text-sm text-slate-500">Received {formatDateTime(enquiry.createdAt)}</span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">Trip request</h2>
              <span className="text-xs text-slate-500">Source: {humanize(enquiry.source)}</span>
            </div>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Destination</dt>
                <dd className="font-medium text-slate-900">{enquiry.destination}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Package</dt>
                <dd className="font-medium text-slate-900">
                  {enquiry.package ? (
                    <Link href={`/packages/${enquiry.package.slug}`} target="_blank" className="text-brand-700 hover:underline">
                      {enquiry.package.title}
                    </Link>
                  ) : (
                    "Custom trip"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Travel date</dt>
                <dd className="font-medium text-slate-900">{formatDate(enquiry.travelDate)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Travellers</dt>
                <dd className="font-medium text-slate-900">
                  {enquiry.adults} adults, {enquiry.children} children
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Budget (per person)</dt>
                <dd className="font-medium text-slate-900">
                  {enquiry.budgetMin || enquiry.budgetMax
                    ? `${enquiry.budgetMin ? formatINR(enquiry.budgetMin) : "?"} – ${
                        enquiry.budgetMax ? formatINR(enquiry.budgetMax) : "?"
                      }`
                    : "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Hotel preference</dt>
                <dd className="font-medium text-slate-900">
                  {enquiry.hotelPreference ? humanize(enquiry.hotelPreference) : "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Meal plan</dt>
                <dd className="font-medium text-slate-900">
                  {enquiry.mealPlan ? humanize(enquiry.mealPlan) : "Not specified"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Vehicle</dt>
                <dd className="font-medium text-slate-900">{enquiry.vehiclePreference ?? "Not specified"}</dd>
              </div>
            </dl>
            {enquiry.message ? (
              <div className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                <p className="text-xs font-medium text-slate-500">Customer notes</p>
                <p className="mt-1 whitespace-pre-line">{enquiry.message}</p>
              </div>
            ) : null}
          </section>

          <section className="card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <h2 className="font-semibold text-slate-900">Itinerary versions</h2>
              <form action={createItineraryAction} className="flex items-center gap-2">
                <input type="hidden" name="enquiryId" value={enquiry.id} />
                <select name="versionName" className="input w-32 py-1.5 text-xs" aria-label="Version name">
                  <option>Standard</option>
                  <option>Budget</option>
                  <option>Premium</option>
                  <option>Luxury</option>
                  <option>Custom</option>
                </select>
                <button type="submit" className="btn-primary px-3 py-2 text-xs">
                  <Plus size={14} aria-hidden /> New itinerary
                </button>
              </form>
            </div>

            {enquiry.itineraries.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                No itinerary yet. Create one from the package template or from scratch.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {enquiry.itineraries.map((itinerary) => (
                  <div key={itinerary.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-slate-900">{itinerary.title}</p>
                        {itinerary.isFinal ? (
                          <span className="badge bg-emerald-100 text-emerald-700">
                            <Star size={11} aria-hidden className="mr-1" /> Final
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {itinerary.versionName} · {itinerary._count.days} days ·{" "}
                        {itinerary._count.items} price items · {formatINR(itinerary.totalPrice)} ·{" "}
                        updated {formatDate(itinerary.updatedAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={itinerary.status} />
                      {itinerary.booking ? (
                        <span className="badge bg-slate-100 text-slate-600">
                          Booking {itinerary.booking.reference}
                        </span>
                      ) : null}
                      <Link
                        href={`/admin/enquiries/${enquiry.id}/itineraries/${itinerary.id}`}
                        className="btn-outline px-3 py-1.5 text-xs"
                      >
                        <FileText size={13} aria-hidden /> Open builder
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {enquiry.bookings.length > 0 || enquiry.invoices.length > 0 ? (
            <section className="card p-5">
              <h2 className="font-semibold text-slate-900">Bookings & invoices</h2>
              <div className="mt-3 space-y-2 text-sm">
                {enquiry.bookings.map((booking) => (
                  <div key={booking.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                    <span>
                      Booking <strong>{booking.reference}</strong> · travel {formatDate(booking.travelDate)}
                    </span>
                    <span className="flex items-center gap-2">
                      <StatusBadge status={booking.status} />
                      <Link href={`/admin/bookings/${booking.id}`} className="text-xs font-semibold text-brand-700 hover:underline">
                        Open
                      </Link>
                    </span>
                  </div>
                ))}
                {enquiry.invoices.map((invoice) => (
                  <div key={invoice.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                    <span>
                      Invoice <strong>{invoice.number}</strong> · {formatINR(invoice.total)}
                    </span>
                    <span className="flex items-center gap-2">
                      <StatusBadge status={invoice.status} />
                      <Link href={`/admin/invoices/${invoice.id}`} className="text-xs font-semibold text-brand-700 hover:underline">
                        Open
                      </Link>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Contact</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-700">
              <li>
                <span className="block text-xs text-slate-500">Name</span>
                {enquiry.name}
              </li>
              <li>
                <span className="block text-xs text-slate-500">Phone</span>
                <a href={`tel:${enquiry.phone}`} className="text-brand-700 hover:underline">
                  {enquiry.phone}
                </a>
              </li>
              <li>
                <span className="block text-xs text-slate-500">Email</span>
                <a href={`mailto:${enquiry.email}`} className="text-brand-700 hover:underline">
                  {enquiry.email}
                </a>
              </li>
              {enquiry.customer ? (
                <li>
                  <span className="block text-xs text-slate-500">Account</span>
                  <Link href={`/admin/customers/${enquiry.customer.id}`} className="text-brand-700 hover:underline">
                    {enquiry.customer.name}
                  </Link>
                </li>
              ) : (
                <li className="text-xs text-slate-500">No customer account for this enquiry.</li>
              )}
            </ul>
          </section>

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Pipeline status</h2>
            <form action={updateEnquiryStatusAction} className="mt-3 space-y-2">
              <input type="hidden" name="id" value={enquiry.id} />
              <select name="status" defaultValue={enquiry.status} className="input">
                {ENQUIRY_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {humanize(value)}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn-primary w-full py-2 text-xs">
                Update status
              </button>
            </form>
            <p className="mt-3 text-xs text-slate-500">
              Assigned to: {enquiry.assignedTo?.name ?? "Unassigned"}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
