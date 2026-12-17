import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { logoutAction } from "@/app/(auth)/actions";

export async function SiteHeader() {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-700 text-sm font-bold text-white">
            {settings.company_name.slice(0, 1)}
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900">
            {settings.company_name}
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <Link href="/" className="hover:text-brand-700">
            Home
          </Link>
          <Link href="/packages" className="hover:text-brand-700">
            Packages
          </Link>
          <Link href="/contact" className="hover:text-brand-700">
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {user ? (
            <>
              <Link
                href={user.role === "CUSTOMER" ? "/account" : "/admin"}
                className="btn-ghost hidden sm:inline-flex"
              >
                {user.role === "CUSTOMER" ? "My account" : "Dashboard"}
              </Link>
              <form action={logoutAction}>
                <button type="submit" className="btn-outline">
                  Sign out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost hidden sm:inline-flex">
                Sign in
              </Link>
              <Link href="/enquiry" className="btn-primary">
                Plan your trip
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
