import Link from "next/link";
import { LogOut } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { AccountNav } from "@/components/account-nav";
import { logoutAction } from "@/app/(auth)/actions";
import { getSettings } from "@/lib/settings";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const [user, settings] = await Promise.all([requireUser(), getSettings()]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-xs font-bold text-white">
              {settings.company_name.slice(0, 1)}
            </span>
            <span className="hidden text-base font-bold text-slate-900 sm:block">
              {settings.company_name}
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/" className="btn-ghost">
              Back to site
            </Link>
            <span className="hidden text-sm text-slate-600 md:inline">{user.name}</span>
            <form action={logoutAction}>
              <button type="submit" className="btn-outline px-3 py-2">
                <LogOut size={15} aria-hidden /> <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 lg:flex-row">
        <aside className="lg:w-60 lg:shrink-0">
          <div className="card p-2">
            <AccountNav />
          </div>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
