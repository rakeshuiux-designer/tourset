import { Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { createReviewAction } from "../actions";

export const metadata = { title: "Reviews" };

export default async function AccountReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; error?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;

  const [reviews, bookings] = await Promise.all([
    prisma.review.findMany({
      where: { customerId: user.id },
      orderBy: { createdAt: "desc" },
      include: { package: { select: { title: true } }, booking: { select: { reference: true } } },
    }),
    prisma.booking.findMany({
      where: { customerId: user.id, status: { in: ["CONFIRMED", "IN_PROGRESS", "COMPLETED"] } },
      orderBy: { travelDate: "desc" },
      select: { id: true, reference: true, travelDate: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reviews</h1>
        <p className="mt-1 text-sm text-slate-500">
          Share your experience. Approved reviews appear on the website.
        </p>
      </div>

      {params.created ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Thank you! Your review is pending approval.
        </p>
      ) : null}
      {params.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{params.error}</p>
      ) : null}

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Write a review</h2>
        <form action={createReviewAction} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="rating" className="label">Rating *</label>
              <select id="rating" name="rating" className="input" required defaultValue="5">
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {value} star{value === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bookingId" className="label">Booking (optional)</label>
              <select id="bookingId" name="bookingId" className="input" defaultValue="">
                <option value="">General review</option>
                {bookings.map((booking) => (
                  <option key={booking.id} value={booking.id}>
                    {booking.reference} · {booking.travelDate.toISOString().slice(0, 10)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="title" className="label">Title</label>
            <input id="title" name="title" className="input" maxLength={120} />
          </div>
          <div>
            <label htmlFor="comment" className="label">Your experience *</label>
            <textarea id="comment" name="comment" rows={4} required className="input" />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary">Submit review</button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">Your reviews</h2>
        {reviews.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-500">No reviews yet.</div>
        ) : (
          reviews.map((review) => (
            <article key={review.id} className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: review.rating }).map((_, index) => (
                    <Star key={index} size={14} fill="currentColor" aria-hidden />
                  ))}
                </div>
                <StatusBadge status={review.status} />
              </div>
              {review.title ? <p className="mt-1 font-semibold text-slate-900">{review.title}</p> : null}
              <p className="mt-1 text-sm text-slate-600">{review.comment}</p>
              <p className="mt-2 text-xs text-slate-500">
                {formatDate(review.createdAt)}
                {review.package ? ` · ${review.package.title}` : ""}
                {review.booking ? ` · ${review.booking.reference}` : ""}
              </p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
