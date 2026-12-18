import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { PackageForm, type PackageInput } from "@/components/admin/package-form";
import { DeletePackageButton } from "@/components/admin/delete-package-button";

export const metadata = { title: "Edit package" };

export default async function EditPackagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [pkg, user] = await Promise.all([
    prisma.package.findUnique({
      where: { id },
      include: { days: { orderBy: { dayNumber: "asc" } } },
    }),
    getCurrentUser(),
  ]);

  if (!pkg) notFound();

  const input: PackageInput = {
    id: pkg.id,
    title: pkg.title,
    slug: pkg.slug,
    state: pkg.state,
    location: pkg.location,
    summary: pkg.summary,
    description: pkg.description,
    highlights: pkg.highlights,
    inclusions: pkg.inclusions,
    exclusions: pkg.exclusions,
    durationDays: pkg.durationDays,
    durationNights: pkg.durationNights,
    basePrice: pkg.basePrice,
    priceNote: pkg.priceNote,
    discountPercent: pkg.discountPercent,
    route: pkg.route,
    features: pkg.features,
    themes: pkg.themes,
    packageType: pkg.packageType,
    hotelCategory: pkg.hotelCategory,
    flightIncluded: pkg.flightIncluded,
    category: pkg.category,
    coverImage: pkg.coverImage,
    seoTitle: pkg.seoTitle,
    seoDescription: pkg.seoDescription,
    featured: pkg.featured,
    published: pkg.published,
    days: pkg.days.map((day) => ({
      dayNumber: day.dayNumber,
      title: day.title,
      description: day.description,
      meals: day.meals,
      hotelCategory: day.hotelCategory,
      hotelName: day.hotelName,
      transfer: day.transfer,
      places: day.places,
      nightStay: day.nightStay,
      activities: day.activities,
    })),
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <nav className="text-xs text-slate-500">
            <Link href="/admin/packages" className="hover:text-brand-700">
              Packages
            </Link>{" "}
            / <span className="text-slate-700">{pkg.title}</span>
          </nav>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">Edit package</h1>
          <p className="mt-1 text-sm text-slate-500">
            Preview on the website:{" "}
            <Link
              href={`/packages/${pkg.slug}`}
              target="_blank"
              className="font-medium text-brand-700 hover:underline"
            >
              /packages/{pkg.slug}
            </Link>
          </p>
        </div>
        {user?.role === "ADMIN" ? <DeletePackageButton id={pkg.id} /> : null}
      </div>
      <PackageForm pkg={input} />
    </div>
  );
}
