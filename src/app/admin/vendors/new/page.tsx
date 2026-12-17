import Link from "next/link";
import { VendorForm } from "@/components/admin/vendor-form";

export const metadata = { title: "New vendor" };

export default function NewVendorPage() {
  return (
    <div className="space-y-6">
      <div>
        <nav className="text-xs text-slate-500">
          <Link href="/admin/vendors" className="hover:text-brand-700">Vendors</Link> /{" "}
          <span className="text-slate-700">New</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">New vendor</h1>
      </div>
      <VendorForm />
    </div>
  );
}
