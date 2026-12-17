import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDateTime, humanize } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { updateComplaintAction } from "../actions";

export const metadata = { title: "Complaint" };

export default async function AdminComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const complaint = await prisma.complaint.findUnique({
    where: { id },
    include: {
      customer: { select: { id: true, name: true, email: true, phone: true } },
      booking: { select: { id: true, reference: true } },
    },
  });

  if (!complaint) notFound();

  return (
    <div className="space-y-6">
      <div>
        <nav className="text-xs text-slate-500">
          <Link href="/admin/complaints" className="hover:text-brand-700">Complaints</Link> /{" "}
          <span className="text-slate-700">{complaint.ticketNo}</span>
        </nav>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">{complaint.ticketNo}</h1>
          <StatusBadge status={complaint.status} />
          <StatusBadge status={complaint.priority} />
        </div>
        <p className="mt-1 text-sm text-slate-500">Raised {formatDateTime(complaint.createdAt)}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">{complaint.subject}</h2>
            <p className="mt-3 whitespace-pre-line text-sm text-slate-600">{complaint.description}</p>
            {complaint.category ? (
              <p className="mt-3 text-xs text-slate-500">Category: {humanize(complaint.category)}</p>
            ) : null}
          </section>

          <section className="card p-5">
            <h2 className="font-semibold text-slate-900">Resolution</h2>
            {complaint.resolution && complaint.status !== "OPEN" ? (
              <p className="mt-2 whitespace-pre-line rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                {complaint.resolution}
              </p>
            ) : null}
            <form action={updateComplaintAction} className="mt-4 space-y-3">
              <input type="hidden" name="id" value={complaint.id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="status" className="label">Status</label>
                  <select id="status" name="status" defaultValue={complaint.status} className="input">
                    {["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((value) => (
                      <option key={value} value={value}>{humanize(value)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="priority" className="label">Priority</label>
                  <select id="priority" name="priority" defaultValue={complaint.priority} className="input">
                    {["LOW", "MEDIUM", "HIGH"].map((value) => (
                      <option key={value} value={value}>{humanize(value)}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="resolution" className="label">Resolution notes (visible to customer)</label>
                <textarea id="resolution" name="resolution" rows={4} defaultValue={complaint.resolution ?? ""} className="input" />
              </div>
              <div className="flex justify-end">
                <button type="submit" className="btn-primary">Update complaint</button>
              </div>
            </form>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5 text-sm">
            <h2 className="font-semibold text-slate-900">Customer</h2>
            <p className="mt-2 font-medium text-slate-900">{complaint.customer?.name ?? "Guest"}</p>
            <p className="text-slate-600">{complaint.customer?.email}</p>
            <p className="text-slate-600">{complaint.customer?.phone}</p>
            {complaint.customer ? (
              <Link href={`/admin/customers/${complaint.customer.id}`} className="mt-2 inline-block text-xs font-semibold text-brand-700 hover:underline">
                Open customer
              </Link>
            ) : null}
          </section>

          {complaint.booking ? (
            <section className="card p-5 text-sm">
              <h2 className="font-semibold text-slate-900">Related booking</h2>
              <Link href={`/admin/bookings/${complaint.booking.id}`} className="mt-2 inline-block font-medium text-brand-700 hover:underline">
                {complaint.booking.reference}
              </Link>
            </section>
          ) : null}

          {complaint.resolvedAt ? (
            <section className="card p-5 text-sm">
              <h2 className="font-semibold text-slate-900">Resolved</h2>
              <p className="mt-1 text-slate-600">{formatDateTime(complaint.resolvedAt)}</p>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
