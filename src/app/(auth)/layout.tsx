import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { Logo } from "@/components/logo";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-900 p-10 text-white lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(226,35,26,0.5),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(255,255,255,0.08),transparent_50%)]" />
        <div className="relative">
          <Link href="/" aria-label="Home">
            <Logo markClassName="h-10 w-10" wordmarkClassName="text-white" />
          </Link>
          <p className="mt-2 text-sm text-brand-100">{settings.tagline}</p>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-3xl font-bold leading-tight">
            Your journey, planned around you.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-brand-100">
            Track your booking, download itineraries and invoices, raise a complaint or share
            feedback from one account.
          </p>
        </div>
        <p className="relative text-xs text-brand-200">
          © {new Date().getFullYear()} {settings.company_name}
        </p>
      </div>
      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center lg:hidden">
            <Link href="/" className="inline-flex" aria-label="Home">
              <Logo />
            </Link>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
