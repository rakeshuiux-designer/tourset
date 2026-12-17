import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { logoutAction } from "@/app/(auth)/actions";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="Home">
          <Logo />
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
