import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate, humanize } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";

export const metadata = { title: "Complaints" };

export default async function AdminComplaintsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const status = params.status?.trim() ?? "";

  const complaints = await prisma.complaint.findMany({
    where: status ? { status } : {},
    orderBy: { createdAt: "desc" },
    include: {
      customer: { select: { name: true, email: true } },
      booking: { select: { reference: true } },
    },
    take: 100,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Complaints</h1>
        <p className="mt-1 text-sm text-slate-500">Support tickets raised by customers.</p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        {["", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((value) => (
          <Link
            key={value || "ALL"}
            href={value ? `/admin/complaints?status=${value}` : "/admin/complaints"}
            className={`rounded-full border px-3 py-1.5 font-medium ${
              status === value
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-slate-300 bg-white text-slate-600"
            }`}
          >
            {value ? humanize(value) : "All"}
          </Link>
        ))}
      </div>

      <div className="card overflow-hidden">
        {complaints.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">No complaints in this view.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Customer</th>
                  <th>Subject</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Raised</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {complaints.map((complaint) => (
                  <tr key={complaint.id}>
                    <td className="font-medium text-slate-900">{complaint.ticketNo}</td>
                    <td>
                      {complaint.customer?.name ?? "Guest"}
                      <div className="text-xs text-slate-500">{complaint.customer?.email}</div>
                    </td>
                    <td>
                      {complaint.subject}
                      {complaint.booking ? (
                        <div className="text-xs text-slate-500">Booking {complaint.booking.reference}</div>
                      ) : null}
                    </td>
                    <td><StatusBadge status={complaint.priority} /></td>
                    <td><StatusBadge status={complaint.status} /></td>
                    <td className="text-xs text-slate-500">{formatDate(complaint.createdAt)}</td>
                    <td className="text-right">
                      <Link href={`/admin/complaints/${complaint.id}`} className="text-sm font-semibold text-brand-700 hover:underline">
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
