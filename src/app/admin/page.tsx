import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck,
  CreditCard,
  Inbox,
  MessageSquareWarning,
  Package,
  ReceiptText,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate, formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Admin dashboard" };

export default async function AdminDashboardPage() {
  const [
    packageCount,
    enquiryCount,
    newEnquiryCount,
    bookingCount,
    collected,
    outstanding,
    openComplaints,
    recentEnquiries,
  ] = await Promise.all([
    prisma.package.count(),
    prisma.enquiry.count(),
    prisma.enquiry.count({ where: { status: "NEW" } }),
    prisma.booking.count({ where: { status: { in: ["CONFIRMED", "IN_PROGRESS"] } } }),
    prisma.payment.aggregate({ _sum: { amount: true }, where: { status: "RECEIVED" } }),
    prisma.invoice.aggregate({
      _sum: { total: true },
      where: { status: { in: ["SENT", "PARTIAL", "OVERDUE"] } },
    }),
    prisma.complaint.count({ where: { status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    prisma.enquiry.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  const stats = [
    {
      label: "New enquiries",
      value: newEnquiryCount,
      sub: `${enquiryCount} total`,
      icon: Inbox,
      href: "/admin/enquiries",
    },
    {
      label: "Active bookings",
      value: bookingCount,
      sub: "Confirmed or in progress",
      icon: CalendarCheck,
      href: "/admin/bookings",
    },
    {
      label: "Payments received",
      value: formatINR(collected._sum.amount ?? 0),
      sub: "All time",
      icon: CreditCard,
      href: "/admin/payments",
    },
    {
      label: "Outstanding",
      value: formatINR(outstanding._sum.total ?? 0),
      sub: "Unpaid invoices",
      icon: ReceiptText,
      href: "/admin/invoices",
    },
    {
      label: "Open complaints",
      value: openComplaints,
      sub: "Need attention",
      icon: MessageSquareWarning,
      href: "/admin/complaints",
    },
    {
      label: "Packages",
      value: packageCount,
      sub: "Published and drafts",
      icon: Package,
      href: "/admin/packages",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Overview of enquiries, bookings and money.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map(({ label, value, sub, icon: Icon, href }) => (
          <Link key={label} href={href} className="card p-5 transition hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">{label}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <Icon size={17} aria-hidden />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
            <p className="mt-0.5 text-xs text-slate-500">{sub}</p>
          </Link>
        ))}
      </div>

      <section className="card">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Recent enquiries</h2>
          <Link
            href="/admin/enquiries"
            className="flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
          >
            View all <ArrowRight size={14} aria-hidden />
          </Link>
        </div>
        {recentEnquiries.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No enquiries yet. They will appear here from the website enquiry form.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Destination</th>
                  <th>Travel date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentEnquiries.map((enquiry) => (
                  <tr key={enquiry.id}>
                    <td className="font-medium text-slate-900">{enquiry.reference}</td>
                    <td>
                      {enquiry.name}
                      <div className="text-xs text-slate-500">{enquiry.phone}</div>
                    </td>
                    <td>{enquiry.destination}</td>
                    <td>{formatDate(enquiry.travelDate)}</td>
                    <td>
                      <StatusBadge status={enquiry.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
