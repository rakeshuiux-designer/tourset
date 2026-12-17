import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { createComplaintAction } from "../actions";

export const metadata = { title: "Complaints" };

export default async function AccountComplaintsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;

  const [complaints, bookings] = await Promise.all([
    prisma.complaint.findMany({
      where: { customerId: user.id },
      orderBy: { createdAt: "desc" },
      include: { booking: { select: { reference: true } } },
    }),
    prisma.booking.findMany({
      where: { customerId: user.id },
      orderBy: { travelDate: "desc" },
      select: { id: true, reference: true, travelDate: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Complaints</h1>
        <p className="mt-1 text-sm text-slate-500">
          Raise an issue and track its resolution.
        </p>
      </div>

      {params.created ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Complaint submitted. Our team will look into it.
        </p>
      ) : null}
      {params.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{params.error}</p>
      ) : null}

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Raise a complaint</h2>
        <form action={createComplaintAction} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="subject" className="label">Subject *</label>
              <input id="subject" name="subject" required className="input" placeholder="Hotel did not match the itinerary" />
            </div>
            <div>
              <label htmlFor="category" className="label">Category</label>
              <select id="category" name="category" className="input" defaultValue="">
                <option value="">General</option>
                <option value="Hotel">Hotel</option>
                <option value="Transport">Transport</option>
                <option value="Guide">Guide</option>
                <option value="Billing">Billing</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="bookingId" className="label">Related booking (optional)</label>
            <select id="bookingId" name="bookingId" className="input" defaultValue="">
              <option value="">Not related to a booking</option>
              {bookings.map((booking) => (
                <option key={booking.id} value={booking.id}>
                  {booking.reference} · {booking.travelDate.toISOString().slice(0, 10)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="description" className="label">What happened? *</label>
            <textarea id="description" name="description" rows={4} required className="input" />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary">Submit complaint</button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Your tickets</h2>
        {complaints.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-500">No complaints raised.</div>
        ) : (
          complaints.map((complaint) => (
            <article key={complaint.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-slate-900">{complaint.ticketNo}</p>
                  <StatusBadge status={complaint.status} />
                  <StatusBadge status={complaint.priority} />
                </div>
                <p className="text-xs text-slate-500">{formatDateTime(complaint.createdAt)}</p>
              </div>
              <p className="mt-2 text-sm font-medium text-slate-800">{complaint.subject}</p>
              <p className="mt-1 text-sm text-slate-600">{complaint.description}</p>
              {complaint.booking ? (
                <p className="mt-1 text-xs text-slate-500">Booking {complaint.booking.reference}</p>
              ) : null}
              {complaint.resolution ? (
                <div className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                  <p className="text-xs font-semibold uppercase tracking-wide">Resolution</p>
                  <p className="mt-1 whitespace-pre-line">{complaint.resolution}</p>
                </div>
              ) : null}
            </article>
          ))
        )}
      </section>
    </div>
  );
}
