import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Check, Clock, MapPin, Phone, Star, X, Hotel, Car, BedDouble, Utensils } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatINR, parseLines } from "@/lib/utils";
import { PackageCard, FeatureIcons } from "@/components/package-card";
import { getSettings } from "@/lib/settings";

const getPackage = cache(async (slug: string) => {
  return prisma.package.findFirst({
    where: { slug, published: true },
    include: {
      days: { orderBy: { dayNumber: "asc" } },
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 6 },
    },
  });
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pkg = await getPackage(slug);
  if (!pkg) return { title: "Package not found" };

  const title = pkg.seoTitle || pkg.title;
  const description =
    pkg.seoDescription || pkg.summary || `Book the ${pkg.title} tour package with us.`;
  return {
    title,
    description,
    alternates: { canonical: `/packages/${pkg.slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      ...(pkg.coverImage ? { images: [{ url: pkg.coverImage, alt: pkg.title }] } : {}),
    },
  };
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [pkg, settings] = await Promise.all([getPackage(slug), getSettings()]);
  if (!pkg) notFound();

  const related = await prisma.package.findMany({
    where: { published: true, state: pkg.state, id: { not: pkg.id } },
    take: 3,
  });

  const highlights = parseLines(pkg.highlights);
  const inclusions = parseLines(pkg.inclusions);
  const exclusions = parseLines(pkg.exclusions);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: pkg.title,
    description: pkg.summary ?? pkg.description ?? undefined,
    touristType: ["Families", "Couples", "Groups"],
    url: `${siteUrl}/packages/${pkg.slug}`,
    ...(pkg.coverImage ? { image: pkg.coverImage } : {}),
    itinerary: {
      "@type": "ItemList",
      numberOfItems: pkg.days.length,
      itemListElement: pkg.days.map((day) => ({
        "@type": "ListItem",
        position: day.dayNumber,
        name: day.title,
        description: day.description ?? undefined,
      })),
    },
    ...(pkg.basePrice > 0
      ? {
          offers: {
            "@type": "Offer",
            price: pkg.basePrice,
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
            url: `${siteUrl}/enquiry?package=${pkg.slug}`,
          },
        }
      : {}),
  };

  const avgRating =
    pkg.reviews.length > 0
      ? pkg.reviews.reduce((sum, review) => sum + review.rating, 0) / pkg.reviews.length
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
        <Link href="/" className="hover:text-brand-700">
          Home
        </Link>{" "}
        /{" "}
        <Link href="/packages" className="hover:text-brand-700">
          Packages
        </Link>{" "}
        /{" "}
        <Link href={`/packages?state=${encodeURIComponent(pkg.state)}`} className="hover:text-brand-700">
          {pkg.state}
        </Link>{" "}
        / <span className="text-slate-700">{pkg.title}</span>
      </nav>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <div className="relative h-56 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 to-brand-900 sm:h-72">
            {pkg.coverImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={pkg.coverImage} alt={pkg.title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-brand-100">
                <MapPin size={48} aria-hidden />
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <span className="badge bg-brand-50 text-brand-700">{pkg.state}</span>
            {pkg.discountPercent && pkg.discountPercent > 0 ? (
              <span className="badge bg-amber-500 text-white">{pkg.discountPercent}% Off</span>
            ) : null}
            <span className="flex items-center gap-1">
              <MapPin size={13} aria-hidden /> {pkg.location}
            </span>
            <span className="flex items-center gap-1">
              <Clock size={13} aria-hidden /> {pkg.durationDays} days / {pkg.durationNights} nights
            </span>
            {avgRating ? (
              <span className="flex items-center gap-1 text-amber-600">
                <Star size={13} aria-hidden fill="currentColor" /> {avgRating.toFixed(1)} (
                {pkg.reviews.length})
              </span>
            ) : null}
          </div>

          <h1 className="mt-2 text-3xl font-bold text-slate-900">{pkg.title}</h1>
          {pkg.summary ? <p className="mt-2 text-slate-600">{pkg.summary}</p> : null}
          {pkg.route ? (
            <p className="mt-2 text-sm text-slate-500">
              <span className="font-medium text-slate-600">Route: </span>
              <span className="text-brand-700">{pkg.route}</span>
            </p>
          ) : null}
          <FeatureIcons features={pkg.features} className="mt-3 max-w-md" />

          <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-600">
            {pkg.hotelCategory ? (
              <span className="badge bg-slate-100">
                <Hotel size={12} className="mr-1" aria-hidden />
                {pkg.hotelCategory === "MIXED" ? "Mixed hotels" : `${pkg.hotelCategory} Star hotels`}
              </span>
            ) : null}
            {pkg.packageType === "GROUP" ? <span className="badge bg-slate-100">Group package</span> : null}
            {pkg.flightIncluded ? <span className="badge bg-slate-100">Flight included</span> : null}
            {(pkg.themes ?? "")
              .split(",")
              .map((theme) => theme.trim())
              .filter(Boolean)
              .map((theme) => (
                <span key={theme} className="badge bg-slate-100">
                  {theme}
                </span>
              ))}
          </div>

          {pkg.description ? (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-slate-900">Overview</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {pkg.description}
              </p>
            </section>
          ) : null}

          {highlights.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-slate-900">Highlights</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                    <Check size={16} aria-hidden className="mt-0.5 shrink-0 text-brand-600" /> {item}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {pkg.days.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-slate-900">Day-wise itinerary</h2>
              <div className="mt-3 space-y-2">
                {pkg.days.map((day, index) => (
                  <details key={day.id} className="card overflow-hidden" open={index === 0}>
                    <summary className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm font-semibold text-slate-900">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                        {day.dayNumber}
                      </span>
                      {day.title}
                    </summary>
                    <div className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
                      {day.description ? <p className="whitespace-pre-line">{day.description}</p> : null}
                      <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                        {day.hotelName || day.hotelCategory ? (
                          <div className="flex items-start gap-1.5">
                            <Hotel size={13} className="mt-0.5 shrink-0 text-brand-600" aria-hidden />
                            <span>
                              <span className="font-medium text-slate-700">Stay: </span>
                              {[day.hotelName, day.hotelCategory].filter(Boolean).join(" · ")}
                            </span>
                          </div>
                        ) : null}
                        {day.transfer ? (
                          <div className="flex items-start gap-1.5">
                            <Car size={13} className="mt-0.5 shrink-0 text-brand-600" aria-hidden />
                            <span>
                              <span className="font-medium text-slate-700">Transfer: </span>
                              {day.transfer}
                            </span>
                          </div>
                        ) : null}
                        {day.meals ? (
                          <div className="flex items-start gap-1.5">
                            <Utensils size={13} className="mt-0.5 shrink-0 text-brand-600" aria-hidden />
                            <span>
                              <span className="font-medium text-slate-700">Meals: </span>
                              {day.meals}
                            </span>
                          </div>
                        ) : null}
                        {day.nightStay ? (
                          <div className="flex items-start gap-1.5">
                            <BedDouble size={13} className="mt-0.5 shrink-0 text-brand-600" aria-hidden />
                            <span>
                              <span className="font-medium text-slate-700">Night stay: </span>
                              {day.nightStay}
                            </span>
                          </div>
                        ) : null}
                        {day.places ? (
                          <div className="flex items-start gap-1.5 sm:col-span-2">
                            <MapPin size={13} className="mt-0.5 shrink-0 text-brand-600" aria-hidden />
                            <span>
                              <span className="font-medium text-slate-700">Places covered: </span>
                              {day.places}
                            </span>
                          </div>
                        ) : null}
                        {day.activities ? (
                          <div className="flex items-start gap-1.5 sm:col-span-2">
                            <Check size={13} className="mt-0.5 shrink-0 text-brand-600" aria-hidden />
                            <span>
                              <span className="font-medium text-slate-700">Activities: </span>
                              {day.activities}
                            </span>
                          </div>
                        ) : null}
                      </dl>
                    </div>
                  </details>
                ))}
              </div>
            </section>
          ) : null}

          {(inclusions.length > 0 || exclusions.length > 0) && (
            <section className="mt-8 grid gap-6 sm:grid-cols-2">
              {inclusions.length > 0 ? (
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Inclusions</h2>
                  <ul className="mt-2 space-y-1.5">
                    {inclusions.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                        <Check size={15} aria-hidden className="mt-0.5 shrink-0 text-emerald-600" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {exclusions.length > 0 ? (
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Exclusions</h2>
                  <ul className="mt-2 space-y-1.5">
                    {exclusions.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                        <X size={15} aria-hidden className="mt-0.5 shrink-0 text-red-500" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          )}

          {pkg.reviews.length > 0 ? (
            <section className="mt-8">
              <h2 className="text-lg font-semibold text-slate-900">Traveller reviews</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {pkg.reviews.map((review) => (
                  <div key={review.id} className="card p-4">
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: review.rating }).map((_, index) => (
                        <Star key={index} size={14} aria-hidden fill="currentColor" />
                      ))}
                    </div>
                    {review.title ? (
                      <p className="mt-2 text-sm font-semibold text-slate-900">{review.title}</p>
                    ) : null}
                    <p className="mt-1 text-sm text-slate-600">{review.comment}</p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Starting from
            </p>
            <p className="mt-1 text-3xl font-bold text-slate-900">
              {pkg.basePrice > 0 ? formatINR(pkg.basePrice) : "On request"}
              {pkg.basePrice > 0 ? (
                <span className="text-sm font-normal text-slate-500"> /person</span>
              ) : null}
            </p>
            {pkg.priceNote ? <p className="mt-1 text-xs text-slate-500">{pkg.priceNote}</p> : null}
            {pkg.basePrice > 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                Indicative total for 2 adults:{" "}
                <strong className="text-slate-700">{formatINR(pkg.basePrice * 2)}</strong> (before taxes)
              </p>
            ) : null}
            <p className="mt-2 text-xs text-slate-500">
              Final price depends on hotel category, meal plan, vehicle and group size.
            </p>
            <Link href={`/enquiry?package=${pkg.slug}`} className="btn-primary mt-4 w-full">
              Enquire now
            </Link>
            <Link
              href={`/enquiry?package=${pkg.slug}&mode=customize`}
              className="btn-outline mt-2 w-full"
            >
              Customize & negotiate
            </Link>
            <a href={`tel:${settings.phone.replace(/\s+/g, "")}`} className="btn-outline mt-2 w-full">
              <Phone size={15} aria-hidden /> {settings.phone}
            </a>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-500">
              <li>• Free itinerary and quote</li>
              <li>• Pay by UPI or bank transfer</li>
              <li>• Hotels, meals, vehicle and guide arranged</li>
            </ul>
          </div>
        </aside>
      </div>

      {related.length > 0 ? (
        <section className="mt-14">
          <h2 className="text-xl font-bold text-slate-900">More in {pkg.state}</h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <PackageCard key={item.id} {...item} phone={settings.phone} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
