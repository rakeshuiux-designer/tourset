import Link from "next/link";
import { PackageForm } from "@/components/admin/package-form";

export const metadata = { title: "New package" };

export default function NewPackagePage() {
  return (
    <div className="space-y-6">
      <div>
        <nav className="text-xs text-slate-500">
          <Link href="/admin/packages" className="hover:text-brand-700">
            Packages
          </Link>{" "}
          / <span className="text-slate-700">New</span>
        </nav>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">New package</h1>
        <p className="mt-1 text-sm text-slate-500">
          Create a package template. You can refine per-customer itineraries later from enquiries.
        </p>
      </div>
      <PackageForm />
    </div>
  );
}
