import Link from "next/link";
import { CalendarCheck, CreditCard, MessageSquareWarning, Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "My account" };

export default async function AccountOverviewPage() {
  const user = await requireUser();

  const [nextBooking, invoiceAgg, openComplaints, reviewCount, recentInvoices] = await Promise.all([
    prisma.booking.findFirst({
      where: { customerId: user.id, status: { in: ["CONFIRMED", "IN_PROGRESS"] } },
      orderBy: { travelDate: "asc" },
      include: { itinerary: { select: { title: true } } },
    }),
    prisma.invoice.aggregate({
      _sum: { total: true },
      where: { customerId: user.id, status: { in: ["SENT", "PARTIAL", "OVERDUE"] } },
    }),
    prisma.complaint.count({
      where: { customerId: user.id, status: { in: ["OPEN", "IN_PROGRESS"] } },
    }),
    prisma.review.count({ where: { customerId: user.id } }),
    prisma.invoice.findMany({
      where: { customerId: user.id },
      orderBy: { issueDate: "desc" },
      take: 5,
    }),
  ]);

  const tiles = [
    {
      label: "Due amount",
      value: formatINR(invoiceAgg._sum.total ?? 0),
      icon: CreditCard,
      href: "/account/invoices",
    },
    {
      label: "Open complaints",
      value: openComplaints,
      icon: MessageSquareWarning,
      href: "/account/complaints",
    },
    { label: "Reviews shared", value: reviewCount, icon: Star, href: "/account/reviews" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hello, {user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your trips, payments and support in one place.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {tiles.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} href={href} className="card p-5 transition hover:shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">{label}</span>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <Icon size={17} aria-hidden />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          </Link>
        ))}
      </div>

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Your next trip</h2>
        {nextBooking ? (
          <div className="mt-4 rounded-xl border border-slate-200 bg-sand/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-slate-900">{nextBooking.reference}</p>
              <StatusBadge status={nextBooking.status} />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {nextBooking.itinerary?.title ?? "Tour booking"}
            </p>
            <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate-500">Travel date</dt>
                <dd className="font-medium text-slate-900">{formatDate(nextBooking.travelDate)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Travellers</dt>
                <dd className="font-medium text-slate-900">
                  {nextBooking.paxAdults} adults{nextBooking.paxChildren ? `, ${nextBooking.paxChildren} children` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Balance</dt>
                <dd className="font-medium text-slate-900">{formatINR(nextBooking.balanceAmount)}</dd>
              </div>
            </dl>
            <Link
              href="/account/trips"
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
            >
              <CalendarCheck size={14} aria-hidden /> View journey details
            </Link>
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            No upcoming trip yet. Once your booking is confirmed it will appear here.
          </p>
        )}
      </section>

      <section className="card">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Recent invoices</h2>
          <Link href="/account/invoices" className="text-sm font-semibold text-brand-700 hover:underline">
            View all
          </Link>
        </div>
        {recentInvoices.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No invoices yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Issued</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentInvoices.map((invoice) => (
                  <tr key={invoice.id}>
                    <td className="font-medium text-slate-900">{invoice.number}</td>
                    <td>{formatDate(invoice.issueDate)}</td>
                    <td>{formatINR(invoice.total)}</td>
                    <td>
                      <StatusBadge status={invoice.status} />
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
