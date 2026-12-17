import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate, formatINR } from "@/lib/utils";

export const metadata = { title: "Packages" };

export default async function AdminPackagesPage() {
  const packages = await prisma.package.findMany({
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { days: true, enquiries: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Packages</h1>
          <p className="mt-1 text-sm text-slate-500">
            {packages.length} package{packages.length === 1 ? "" : "s"} · templates used to build
            customer itineraries.
          </p>
        </div>
        <Link href="/admin/packages/new" className="btn-primary">
          <Plus size={16} aria-hidden /> New package
        </Link>
      </div>

      <div className="card overflow-hidden">
        {packages.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No packages yet.{" "}
            <Link href="/admin/packages/new" className="font-semibold text-brand-700 hover:underline">
              Create your first package
            </Link>
            .
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Package</th>
                  <th>State</th>
                  <th>Duration</th>
                  <th>From</th>
                  <th>Status</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {packages.map((pkg) => (
                  <tr key={pkg.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <span className="block h-10 w-14 shrink-0 overflow-hidden rounded-md bg-slate-100">
                          {pkg.coverImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={pkg.coverImage} alt="" className="h-full w-full object-cover" />
                          ) : null}
                        </span>
                        <span>
                          <span className="block font-medium text-slate-900">{pkg.title}</span>
                          <span className="block text-xs text-slate-500">/{pkg.slug}</span>
                        </span>
                      </div>
                    </td>
                    <td>{pkg.state}</td>
                    <td>
                      {pkg.durationDays}D / {pkg.durationNights}N
                      <div className="text-xs text-slate-500">{pkg._count.days} days written</div>
                    </td>
                    <td>{pkg.basePrice > 0 ? formatINR(pkg.basePrice) : "On request"}</td>
                    <td>
                      <span
                        className={`badge ${
                          pkg.published ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {pkg.published ? "Published" : "Draft"}
                      </span>
                      {pkg.featured ? (
                        <span className="badge ml-1 bg-amber-100 text-amber-700">Featured</span>
                      ) : null}
                    </td>
                    <td className="text-xs text-slate-500">{formatDate(pkg.updatedAt)}</td>
                    <td className="text-right">
                      <Link
                        href={`/admin/packages/${pkg.id}`}
                        className="text-sm font-semibold text-brand-700 hover:underline"
                      >
                        Edit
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
