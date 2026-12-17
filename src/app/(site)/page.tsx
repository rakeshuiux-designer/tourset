import Link from "next/link";
import type { Metadata } from "next";
import { Search, ShieldCheck, Headset, MapPinned, Sparkles } from "lucide-react";
import { prisma } from "@/lib/db";
import { PackageCard } from "@/components/package-card";
import { TrustStrip } from "@/components/trust-strip";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [settings, featured, totalPackages, stateGroups] = await Promise.all([
    getSettings(),
    prisma.package.findMany({
      where: { published: true },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      take: 6,
    }),
    prisma.package.count({ where: { published: true } }),
    prisma.package.groupBy({
      by: ["state"],
      where: { published: true },
      _count: { _all: true },
    }),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "TravelAgency",
            name: settings.company_name,
            description: settings.tagline,
            url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
            telephone: settings.phone,
            email: settings.email,
            address: {
              "@type": "PostalAddress",
              streetAddress: settings.address,
              addressCountry: "IN",
            },
            sameAs: [settings.instagram, settings.facebook, settings.youtube].filter(Boolean),
          }),
        }}
      />
      <section className="relative overflow-hidden bg-brand-900 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_25%,rgba(226,35,26,0.45),transparent_50%),radial-gradient(circle_at_85%_70%,rgba(255,255,255,0.08),transparent_45%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-20 sm:py-28">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-100">
            <Sparkles size={14} aria-hidden /> {settings.tagline}
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
            Handcrafted journeys across India, built around your budget.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-brand-100 sm:text-lg">
            From Kashmir to Kerala. Choose a tour package or tell us your plan, and our team
            prepares a complete itinerary with hotels, meals, vehicle and guide.
          </p>

          <form action="/packages" className="mt-8 flex max-w-xl flex-col gap-2 sm:flex-row">
            <label htmlFor="hero-search" className="sr-only">
              Search destinations
            </label>
            <div className="relative flex-1">
              <Search
                size={18}
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                id="hero-search"
                name="q"
                placeholder="Search Kashmir, Kerala, Rajasthan…"
                className="w-full rounded-lg border-0 bg-white py-3 pl-10 pr-3 text-sm text-slate-900 shadow-sm outline-none"
              />
            </div>
            <button type="submit" className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-brand-700 transition hover:bg-brand-50">
              Search packages
            </button>
          </form>

          <div className="mt-8 flex flex-wrap gap-6 text-sm text-brand-100">
            <span><strong className="text-white">{totalPackages}+</strong> curated packages</span>
            <span><strong className="text-white">{stateGroups.length}</strong> states covered</span>
            <span><strong className="text-white">Custom</strong> itineraries</span>
          </div>
        </div>
      </section>

      <TrustStrip />

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Popular packages</h2>
            <p className="mt-1 text-sm text-slate-500">
              Starting points you can customise with our team.
            </p>
          </div>
          <Link href="/packages" className="text-sm font-semibold text-brand-700 hover:underline">
            View all packages →
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="card mt-6 p-10 text-center text-sm text-slate-500">
            Packages will appear here once they are added in the admin panel.
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((pkg) => (
              <PackageCard key={pkg.id} {...pkg} phone={settings.phone} />
            ))}
          </div>
        )}
      </section>

      {stateGroups.length > 0 ? (
        <section className="border-y border-slate-200 bg-sand">
          <div className="mx-auto max-w-6xl px-4 py-10">
            <h2 className="text-lg font-semibold text-slate-900">Explore by state</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {stateGroups.map((group) => (
                <Link
                  key={group.state}
                  href={`/packages?state=${encodeURIComponent(group.state)}`}
                  className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-600 hover:text-brand-700"
                >
                  {group.state} <span className="text-slate-400">({group._count._all})</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-2xl font-bold text-slate-900">How it works</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {[
            {
              icon: MapPinned,
              title: "1. Tell us your plan",
              text: "Destination, dates, group size and budget. Use the enquiry form or call us.",
            },
            {
              icon: Sparkles,
              title: "2. We craft the itinerary",
              text: "Our team matches hotels, meals, vehicles and guides to your budget and shares a PDF.",
            },
            {
              icon: ShieldCheck,
              title: "3. Travel worry-free",
              text: "Pay by UPI or bank transfer, track everything in your account, and travel with support.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="card p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <Icon size={20} aria-hidden />
              </span>
              <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-brand-800 p-8 text-white sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold">Have a destination in mind?</h2>
            <p className="mt-2 text-sm text-brand-100">
              Share your dates, group size and budget. We will prepare a personalised itinerary
              with hotel and meal options for you.
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/enquiry" className="btn bg-white text-brand-800 hover:bg-brand-50">
              Get a free quote
            </Link>
            <Link href="/contact" className="btn border border-white/40 text-white hover:bg-white/10">
              <Headset size={16} aria-hidden /> Contact
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
