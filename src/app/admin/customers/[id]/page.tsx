import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDate, formatDateTime, formatINR, humanize } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Customer" };

export default async function AdminCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customer = await prisma.user.findUnique({
    where: { id },
    include: {
      enquiries: { orderBy: { createdAt: "desc" }, take: 20 },
      bookings: { orderBy: { travelDate: "desc" }, include: { itinerary: { select: { title: true } } } },
      invoices: { orderBy: { issueDate: "desc" } },
      complaints: { orderBy: { createdAt: "desc" } },
      reviews: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!customer) notFound();

  return (
    <div className="space-y-6">
      <div>
        <nav className="text-xs text-slate-500">
          <Link href="/admin/customers" className="hover:text-brand-700">Customers</Link> /{" "}
          <span className="text-slate-700">{customer.name}</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">{customer.name}</h1>
          <span className="badge bg-slate-100 text-slate-600">{humanize(customer.role)}</span>
          {!customer.active ? <span className="badge bg-red-100 text-red-700">Inactive</span> : null}
        </div>
        <p className="mt-1 text-sm text-slate-500">
          {customer.email} · {customer.phone ?? "No phone"} · joined {formatDate(customer.createdAt)}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {[
          ["Enquiries", customer.enquiries.length + (customer.enquiries.length === 20 ? "+" : "")],
          ["Bookings", customer.bookings.length],
          ["Invoices", customer.invoices.length],
          ["Complaints", customer.complaints.length],
        ].map(([label, value]) => (
          <div key={String(label)} className="card p-4">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <section className="card">
        <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">Bookings</h2>
        {customer.bookings.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No bookings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Itinerary</th>
                  <th>Travel date</th>
                  <th>Total</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {customer.bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className="font-medium text-slate-900">{booking.reference}</td>
                    <td>{booking.itinerary?.title ?? "—"}</td>
                    <td>{formatDate(booking.travelDate)}</td>
                    <td>{formatINR(booking.totalAmount)}</td>
                    <td>{formatINR(booking.balanceAmount)}</td>
                    <td><StatusBadge status={booking.status} /></td>
                    <td className="text-right">
                      <Link href={`/admin/bookings/${booking.id}`} className="text-sm font-semibold text-brand-700 hover:underline">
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

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">Enquiries</h2>
          <div className="divide-y divide-slate-100">
            {customer.enquiries.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No enquiries.</p>
            ) : (
              customer.enquiries.map((enquiry) => (
                <div key={enquiry.id} className="flex items-center justify-between gap-2 px-5 py-3 text-sm">
                  <div>
                    <Link href={`/admin/enquiries/${enquiry.id}`} className="font-medium text-brand-700 hover:underline">
                      {enquiry.reference}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {enquiry.destination} · {formatDate(enquiry.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={enquiry.status} />
                </div>
              ))
            )}
          </div>
        </section>

        <section className="card">
          <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">Complaints & reviews</h2>
          <div className="divide-y divide-slate-100">
            {customer.complaints.map((complaint) => (
              <div key={complaint.id} className="flex items-center justify-between gap-2 px-5 py-3 text-sm">
                <div>
                  <Link href={`/admin/complaints/${complaint.id}`} className="font-medium text-brand-700 hover:underline">
                    {complaint.ticketNo}
                  </Link>
                  <p className="text-xs text-slate-500">{complaint.subject}</p>
                </div>
                <StatusBadge status={complaint.status} />
              </div>
            ))}
            {customer.reviews.map((review) => (
              <div key={review.id} className="px-5 py-3 text-sm">
                <p className="font-medium text-slate-800">
                  {"★".repeat(review.rating)} <span className="text-xs font-normal text-slate-500">{review.status}</span>
                </p>
                <p className="text-xs text-slate-500">{review.comment}</p>
              </div>
            ))}
            {customer.complaints.length === 0 && customer.reviews.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">Nothing yet.</p>
            ) : null}
          </div>
        </section>
      </div>

      <section className="card">
        <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">Invoices</h2>
        {customer.invoices.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No invoices.</p>
        ) : (
          <table className="table-base">
            <thead>
              <tr>
                <th>Number</th>
                <th>Issued</th>
                <th>Total</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {customer.invoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td className="font-medium text-slate-900">{invoice.number}</td>
                  <td>{formatDateTime(invoice.issueDate)}</td>
                  <td>{formatINR(invoice.total)}</td>
                  <td><StatusBadge status={invoice.status} /></td>
                  <td className="text-right">
                    <Link href={`/admin/invoices/${invoice.id}`} className="text-sm font-semibold text-brand-700 hover:underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
