import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate, formatINR, cn } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { ENQUIRY_STATUSES } from "@/lib/enquiry";

export const metadata = { title: "Enquiries" };

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const params = await searchParams;
  const status = params.status?.trim() ?? "";
  const q = params.q?.trim() ?? "";

  const where = {
    ...(status ? { status } : {}),
    ...(q
      ? {
          OR: [
            { reference: { contains: q } },
            { name: { contains: q } },
            { phone: { contains: q } },
            { email: { contains: q } },
            { destination: { contains: q } },
          ],
        }
      : {}),
  };

  const [enquiries, groups] = await Promise.all([
    prisma.enquiry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        package: { select: { title: true } },
        _count: { select: { itineraries: true } },
      },
      take: 100,
    }),
    prisma.enquiry.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  const countFor = (value: string) =>
    groups.find((group) => group.status === value)?._count._all ?? 0;
  const total = groups.reduce((sum, group) => sum + group._count._all, 0);

  const buildHref = (overrides: Record<string, string>) => {
    const sp = new URLSearchParams();
    const values = { status, q, ...overrides };
    for (const [key, value] of Object.entries(values)) {
      if (value) sp.set(key, value);
    }
    const query = sp.toString();
    return query ? `/admin/enquiries?${query}` : "/admin/enquiries";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Enquiries</h1>
          <p className="mt-1 text-sm text-slate-500">
            {total} total · {countFor("NEW")} new
          </p>
        </div>
        <form action="/admin/enquiries" className="flex gap-2">
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <input
            name="q"
            defaultValue={q}
            placeholder="Search reference, name, phone…"
            aria-label="Search enquiries"
            className="input w-64"
          />
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={buildHref({ status: "" })}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium",
            status ? "border-slate-300 bg-white text-slate-600" : "border-brand-700 bg-brand-700 text-white",
          )}
        >
          All ({total})
        </Link>
        {ENQUIRY_STATUSES.map((value) => (
          <Link
            key={value}
            href={buildHref({ status: value })}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium capitalize",
              status === value
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-slate-300 bg-white text-slate-600",
            )}
          >
            {value.toLowerCase()} ({countFor(value)})
          </Link>
        ))}
      </div>

      <div className="card overflow-hidden">
        {enquiries.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">No enquiries match this filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Destination</th>
                  <th>Travel</th>
                  <th>Budget</th>
                  <th>Status</th>
                  <th>Quotes</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {enquiries.map((enquiry) => (
                  <tr key={enquiry.id}>
                    <td>
                      <span className="block font-medium text-slate-900">{enquiry.reference}</span>
                      <span className="block text-xs text-slate-500">
                        {formatDate(enquiry.createdAt)}
                      </span>
                    </td>
                    <td>
                      {enquiry.name}
                      <div className="text-xs text-slate-500">{enquiry.phone}</div>
                    </td>
                    <td>
                      {enquiry.destination}
                      {enquiry.package ? (
                        <div className="text-xs text-slate-500">{enquiry.package.title}</div>
                      ) : null}
                    </td>
                    <td>
                      {formatDate(enquiry.travelDate)}
                      <div className="text-xs text-slate-500">
                        {enquiry.adults}A{enquiry.children ? ` · ${enquiry.children}C` : ""}
                      </div>
                    </td>
                    <td className="text-xs">
                      {enquiry.budgetMin || enquiry.budgetMax
                        ? `${enquiry.budgetMin ? formatINR(enquiry.budgetMin) : "?"} – ${
                            enquiry.budgetMax ? formatINR(enquiry.budgetMax) : "?"
                          }`
                        : "—"}
                    </td>
                    <td>
                      <StatusBadge status={enquiry.status} />
                    </td>
                    <td>{enquiry._count.itineraries}</td>
                    <td className="text-right">
                      <Link
                        href={`/admin/enquiries/${enquiry.id}`}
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
