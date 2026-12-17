import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { VendorForm } from "@/components/admin/vendor-form";
import { deleteVendorAction } from "../actions";

export const metadata = { title: "Edit vendor" };

export default async function EditVendorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [vendor, user] = await Promise.all([
    prisma.vendor.findUnique({ where: { id } }),
    getCurrentUser(),
  ]);
  if (!vendor) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <nav className="text-xs text-slate-500">
            <Link href="/admin/vendors" className="hover:text-brand-700">Vendors</Link> /{" "}
            <span className="text-slate-700">{vendor.name}</span>
          </nav>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Edit vendor</h1>
        </div>
        {user?.role === "ADMIN" ? (
          <form action={deleteVendorAction}>
            <input type="hidden" name="id" value={vendor.id} />
            <button type="submit" className="btn-danger">Delete vendor</button>
          </form>
        ) : null}
      </div>
      <VendorForm
        vendor={{
          id: vendor.id,
          name: vendor.name,
          type: vendor.type,
          contactName: vendor.contactName,
          phone: vendor.phone,
          email: vendor.email,
          address: vendor.address,
          city: vendor.city,
          state: vendor.state,
          notes: vendor.notes,
          active: vendor.active,
        }}
      />
    </div>
  );
}
