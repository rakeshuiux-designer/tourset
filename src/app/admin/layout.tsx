import Link from "next/link";
import { ExternalLink, LogOut } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { AdminNav } from "@/components/admin-nav";
import { logoutAction } from "@/app/(auth)/actions";
import { getSettings } from "@/lib/settings";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, settings] = await Promise.all([requireStaff(), getSettings()]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-xs font-bold text-white">
              {settings.company_name.slice(0, 1)}
            </span>
            <span className="hidden text-base font-bold text-slate-900 sm:block">
              {settings.company_name}
            </span>
            <span className="badge bg-brand-50 text-brand-700">Admin</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/" className="btn-ghost hidden sm:inline-flex" target="_blank">
              <ExternalLink size={15} aria-hidden /> View site
            </Link>
            <span className="hidden text-sm text-slate-600 md:inline">
              {user.name}
              <span className="ml-2 badge bg-slate-100 text-slate-600">{user.role}</span>
            </span>
            <form action={logoutAction}>
              <button type="submit" className="btn-outline px-3 py-2">
                <LogOut size={15} aria-hidden /> <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="card sticky top-20 p-2">
            <AdminNav />
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <div className="mb-4 lg:hidden">
            <AdminNav compact />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
