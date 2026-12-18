import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate, formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Bookings" };

export default async function AdminBookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = params.status?.trim() ?? "";

  const bookings = await prisma.booking.findMany({
    where: status ? { status } : {},
    orderBy: { travelDate: "desc" },
    include: {
      customer: { select: { name: true } },
      enquiry: { select: { reference: true, name: true } },
      itinerary: { select: { title: true } },
      _count: { select: { invoices: true, payments: true } },
    },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Bookings</h1>
          <p className="mt-1 text-sm text-slate-500">{bookings.length} shown</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {["", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"].map((value) => (
            <Link
              key={value || "ALL"}
              href={value ? `/admin/bookings?status=${value}` : "/admin/bookings"}
              className={`rounded-full border px-3 py-1.5 font-medium ${
                status === value
                  ? "border-brand-700 bg-brand-700 text-white"
                  : "border-slate-300 bg-white text-slate-600"
              }`}
            >
              {value ? value.replace("_", " ").toLowerCase() : "all"}
            </Link>
          ))}
        </div>
      </div>

      <div className="card overflow-hidden">
        {bookings.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">
            No bookings yet. Convert a final itinerary into a booking from the enquiry page.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Travel date</th>
                  <th>Total</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <span className="block font-medium text-slate-900">{booking.reference}</span>
                      <span className="block text-xs text-slate-500">
                        {booking.enquiry?.reference ?? "Direct"}
                      </span>
                    </td>
                    <td>
                      {booking.customer?.name ?? booking.enquiry?.name ?? "Guest"}
                      <div className="text-xs text-slate-500">{booking.itinerary?.title}</div>
                    </td>
                    <td>{formatDate(booking.travelDate)}</td>
                    <td>{formatINR(booking.totalAmount)}</td>
                    <td className={booking.balanceAmount > 0 ? "font-semibold text-amber-700" : "text-emerald-700"}>
                      {formatINR(booking.balanceAmount)}
                    </td>
                    <td>
                      <StatusBadge status={booking.status} />
                    </td>
                    <td className="text-right">
                      <Link
                        href={`/admin/bookings/${booking.id}`}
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
      </div>
    </div>
  );
}
