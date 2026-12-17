import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { Logo } from "@/components/logo";

export async function SiteFooter() {
  const settings = await getSettings();

  return (
    <footer className="mt-auto border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo variant="light" className="h-8" />
          <p className="mt-2 text-sm text-slate-400">{settings.tagline}</p>
          <div className="mt-2 text-sm text-slate-400">
            <p>{settings.address}</p>
            <p className="mt-2">
              {settings.company_role} for {settings.agent_regions}
            </p>
            <p>Agent ID: {settings.agent_id}</p>
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Explore</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/" className="hover:text-white">
                Home
              </Link>
            </li>
            <li>
              <Link href="/packages" className="hover:text-white">
                Tour packages
              </Link>
            </li>
            <li>
              <Link href="/enquiry" className="hover:text-white">
                Plan your trip
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white">
                Contact
              </Link>
            </li>
            <li>
              <Link href="/app" className="hover:text-white">
                Android app
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Account</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/login" className="hover:text-white">
                Sign in
              </Link>
            </li>
            <li>
              <Link href="/register" className="hover:text-white">
                Create account
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-white">
                My trips
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Contact</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a href={`tel:${settings.phone.replace(/\s+/g, "")}`} className="hover:text-white">
                {settings.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${settings.email}`} className="hover:text-white">
                {settings.email}
              </a>
            </li>
            {settings.whatsapp ? (
              <li>
                <a href={`https://wa.me/${settings.whatsapp.replace(/\D/g, "")}`} className="hover:text-white">
                  WhatsApp
                </a>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {settings.company_name}. All rights reserved.
      </div>
    </footer>
  );
}
