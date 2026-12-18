import Link from "next/link";
import { CalendarDays, MapPin } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "My trips" };

export default async function AccountTripsPage() {
  const user = await requireUser();
  const bookings = await prisma.booking.findMany({
    where: { customerId: user.id },
    orderBy: { travelDate: "desc" },
    include: {
      itinerary: { select: { id: true, title: true, versionName: true, quotationRef: true } },
      invoices: { select: { id: true, number: true, status: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My trips</h1>
        <p className="mt-1 text-sm text-slate-500">
          Journey details, booking dates and final itineraries.
        </p>
      </div>

      {bookings.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          No trips yet. Once your booking is confirmed it will appear here.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <Link
              key={booking.id}
              href={`/account/trips/${booking.id}`}
              className="card flex flex-wrap items-center justify-between gap-4 p-5 transition hover:shadow-md"
            >
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-slate-900">{booking.reference}</p>
                  <StatusBadge status={booking.status} />
                </div>
                <p className="mt-1 flex items-center gap-1 text-sm text-slate-600">
                  <MapPin size={14} aria-hidden /> {booking.itinerary?.title ?? "Tour booking"}
                </p>
                <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                  <CalendarDays size={13} aria-hidden /> Travel {formatDate(booking.travelDate)}
                  {booking.returnDate ? ` – ${formatDate(booking.returnDate)}` : ""} ·{" "}
                  {booking.paxAdults} adults{booking.paxChildren ? `, ${booking.paxChildren} children` : ""}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="text-xs text-slate-500">Balance</p>
                <p className="font-bold text-slate-900">{formatINR(booking.balanceAmount)}</p>
                <p className="text-xs text-slate-500">of {formatINR(booking.totalAmount)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
