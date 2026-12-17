import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { humanize } from "@/lib/utils";

export const metadata = { title: "Vendors" };

export default async function AdminVendorsPage() {
  const vendors = await prisma.vendor.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vendors</h1>
          <p className="mt-1 text-sm text-slate-500">
            Hotel, vehicle and guide partners used while building itineraries.
          </p>
        </div>
        <Link href="/admin/vendors/new" className="btn-primary">
          <Plus size={16} aria-hidden /> New vendor
        </Link>
      </div>

      <div className="card overflow-hidden">
        {vendors.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">
            No vendors yet.{" "}
            <Link href="/admin/vendors/new" className="font-semibold text-brand-700 hover:underline">
              Add your first vendor
            </Link>
            .
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Type</th>
                  <th>Contact</th>
                  <th>City</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {vendors.map((vendor) => (
                  <tr key={vendor.id}>
                    <td className="font-medium text-slate-900">{vendor.name}</td>
                    <td>{humanize(vendor.type)}</td>
                    <td>
                      {vendor.contactName ?? "—"}
                      <div className="text-xs text-slate-500">{vendor.phone ?? vendor.email ?? ""}</div>
                    </td>
                    <td>{vendor.city ?? "—"}</td>
                    <td>
                      <span className={`badge ${vendor.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                        {vendor.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="text-right">
                      <Link href={`/admin/vendors/${vendor.id}`} className="text-sm font-semibold text-brand-700 hover:underline">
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
