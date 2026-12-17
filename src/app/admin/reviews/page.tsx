import Link from "next/link";
import { Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { updateReviewStatusAction } from "./actions";

export const metadata = { title: "Reviews" };

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = params.status?.trim() ?? "";

  const reviews = await prisma.review.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { name: true } },
      package: { select: { title: true } },
      booking: { select: { reference: true } },
    },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Reviews</h1>
        <p className="mt-1 text-sm text-slate-500">
          Approve reviews to show them on package pages.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {["", "PENDING", "APPROVED", "REJECTED"].map((value) => (
          <Link
            key={value || "ALL"}
            href={value ? `/admin/reviews?status=${value}` : "/admin/reviews"}
            className={`rounded-full border px-3 py-1.5 font-medium ${
              status === value
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-slate-300 bg-white text-slate-600"
            }`}
          >
            {value ? value.toLowerCase() : "all"}
          </Link>
        ))}
      </div>

      {reviews.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">No reviews in this view.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <article key={review.id} className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: review.rating }).map((_, index) => (
                      <Star key={index} size={14} fill="currentColor" aria-hidden />
                    ))}
                  </div>
                  {review.title ? <p className="mt-1 font-semibold text-slate-900">{review.title}</p> : null}
                </div>
                <StatusBadge status={review.status} />
              </div>
              <p className="mt-2 text-sm text-slate-600">{review.comment}</p>
              <p className="mt-3 text-xs text-slate-500">
                {review.customer?.name ?? "Guest"}
                {review.package ? ` · ${review.package.title}` : ""}
                {review.booking ? ` · ${review.booking.reference}` : ""} · {formatDate(review.createdAt)}
              </p>
              <div className="mt-3 flex gap-2">
                {review.status !== "APPROVED" ? (
                  <form action={updateReviewStatusAction}>
                    <input type="hidden" name="id" value={review.id} />
                    <input type="hidden" name="status" value="APPROVED" />
                    <button type="submit" className="btn-primary px-3 py-1.5 text-xs">Approve</button>
                  </form>
                ) : null}
                {review.status !== "REJECTED" ? (
                  <form action={updateReviewStatusAction}>
                    <input type="hidden" name="id" value={review.id} />
                    <input type="hidden" name="status" value="REJECTED" />
                    <button type="submit" className="btn-outline px-3 py-1.5 text-xs">Reject</button>
                  </form>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
