import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, FileText, Hotel, MapPin, Utensils, Car } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate, formatINR, humanize } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Trip details" };

export default async function AccountTripDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();

  const booking = await prisma.booking.findFirst({
    where: { id, customerId: user.id },
    include: {
      itinerary: {
        include: { days: { orderBy: { dayNumber: "asc" } }, items: true },
      },
      invoices: { orderBy: { issueDate: "desc" } },
      payments: { orderBy: { paidAt: "desc" } },
      supplierAssignments: {
        where: {
          OR: [
            { releaseHotel: true },
            { releaseVehicle: true },
            { releaseDriver: true },
            { releaseGuide: true },
          ],
        },
        select: {
          id: true,
          serviceType: true,
          hotelName: true,
          vehicleType: true,
          driverName: true,
          driverPhone: true,
          guideName: true,
          guidePhone: true,
          pickupAt: true,
          releaseHotel: true,
          releaseVehicle: true,
          releaseDriver: true,
          releaseGuide: true,
        },
      },
    },
  });

  if (!booking) notFound();

  // Strict visibility: unreleased information is dropped on the server
  // and never reaches the HTML sent to the customer.
  const arrangements = booking.supplierAssignments
    .map((assignment) => {
      const rows: { label: string; value: string }[] = [];
      if (assignment.releaseHotel && assignment.hotelName) {
        rows.push({ label: "Hotel", value: assignment.hotelName });
      }
      if (assignment.releaseVehicle && assignment.vehicleType) {
        rows.push({ label: "Vehicle", value: assignment.vehicleType });
      }
      if (assignment.releaseDriver && (assignment.driverName || assignment.driverPhone)) {
        rows.push({
          label: "Driver",
          value: [assignment.driverName, assignment.driverPhone].filter(Boolean).join(" · "),
        });
      }
      if (assignment.releaseGuide && (assignment.guideName || assignment.guidePhone)) {
        rows.push({
          label: "Guide",
          value: [assignment.guideName, assignment.guidePhone].filter(Boolean).join(" · "),
        });
      }
      if (assignment.releaseVehicle && assignment.pickupAt) {
        rows.push({ label: "Pickup", value: assignment.pickupAt });
      }
      return { id: assignment.id, serviceType: assignment.serviceType, rows };
    })
    .filter((assignment) => assignment.rows.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <nav className="text-xs text-slate-500">
            <Link href="/account/trips" className="hover:text-brand-700">My trips</Link> /{" "}
            <span className="text-slate-700">{booking.reference}</span>
          </nav>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{booking.reference}</h1>
            <StatusBadge status={booking.status} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Booked {formatDate(booking.bookedAt)} · Travel {formatDate(booking.travelDate)}
            {booking.returnDate ? ` – ${formatDate(booking.returnDate)}` : ""}
          </p>
        </div>
        {booking.itinerary ? (
          <Link href={`/documents/itinerary/${booking.itinerary.id}/pdf`} className="btn-primary">
            <Download size={15} aria-hidden /> Itinerary PDF
          </Link>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <p className="text-xs text-slate-500">Total</p>
          <p className="text-xl font-bold text-slate-900">{formatINR(booking.totalAmount)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Paid</p>
          <p className="text-xl font-bold text-emerald-700">{formatINR(booking.advanceAmount)}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-slate-500">Balance</p>
          <p className="text-xl font-bold text-amber-700">{formatINR(booking.balanceAmount)}</p>
        </div>
      </div>

      {arrangements.length > 0 ? (
        <section className="card p-5">
          <h2 className="font-semibold text-slate-900">Travel arrangements</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {arrangements.map((arrangement) => (
              <div key={arrangement.id} className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-900">
                  {humanize(arrangement.serviceType)}
                </p>
                <dl className="mt-2 space-y-1 text-sm">
                  {arrangement.rows.map((row) => (
                    <div key={row.label} className="flex gap-2">
                      <dt className="w-16 shrink-0 text-xs text-slate-500">{row.label}</dt>
                      <dd className="text-slate-700">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {booking.itinerary ? (
        <section className="card p-5">
          <h2 className="font-semibold text-slate-900">{booking.itinerary.title}</h2>
          <p className="text-xs text-slate-500">Version {booking.itinerary.versionName}</p>

          <div className="mt-4 space-y-3">
            {booking.itinerary.days.map((day) => (
              <div key={day.id} className="rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-semibold text-slate-900">
                  Day {day.dayNumber} · {day.title}
                </p>
                {day.description ? (
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{day.description}</p>
                ) : null}
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-500">
                  {day.hotelName ? (
                    <span className="badge bg-slate-100"><Hotel size={11} className="mr-1" aria-hidden /> {day.hotelName}</span>
                  ) : null}
                  {day.vehicle ? (
                    <span className="badge bg-slate-100"><Car size={11} className="mr-1" aria-hidden /> {day.vehicle}</span>
                  ) : null}
                  {[day.breakfast && "Breakfast", day.lunch && "Lunch", day.dinner && "Dinner"]
                    .filter(Boolean)
                    .length ? (
                    <span className="badge bg-slate-100">
                      <Utensils size={11} className="mr-1" aria-hidden />
                      {[day.breakfast && "Breakfast", day.lunch && "Lunch", day.dinner && "Dinner"]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  ) : null}
                  {day.overnightStay ? (
                    <span className="badge bg-slate-100"><MapPin size={11} className="mr-1" aria-hidden /> {day.overnightStay}</span>
                  ) : null}
                </div>
                {day.places ? <p className="mt-1 text-xs text-slate-500">Places: {day.places}</p> : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">Invoices</h2>
          {booking.invoices.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No invoices yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {booking.invoices.map((invoice) => (
                <div key={invoice.id} className="flex items-center justify-between gap-2 px-5 py-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-900">{invoice.number}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(invoice.issueDate)} · {formatINR(invoice.total)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={invoice.status} />
                    <Link href={`/documents/invoice/${invoice.id}/pdf`} className="btn-outline px-2.5 py-1.5 text-xs">
                      <FileText size={13} aria-hidden /> PDF
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">Payments</h2>
          {booking.payments.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No payments recorded.</p>
          ) : (
            <table className="table-base">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {booking.payments.map((payment) => (
                  <tr key={payment.id}>
                    <td>{formatDate(payment.paidAt)}</td>
                    <td>{humanize(payment.method)}</td>
                    <td className="font-medium">{formatINR(payment.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
