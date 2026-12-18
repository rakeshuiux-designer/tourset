import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { prisma } from "@/lib/db";
import { PackageCard } from "@/components/package-card";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Tour packages across India",
  description:
    "Browse tour packages by state and destination. Kashmir, Kerala, Rajasthan, Goa, Himachal, Ladakh and more, with hotels, meals, vehicle and guide.",
  alternates: { canonical: "/packages" },
};

const PAGE_SIZE = 12;

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    state?: string;
    category?: string;
    nights?: string;
    budget?: string;
    hotel?: string;
    theme?: string;
    type?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const state = params.state?.trim() ?? "";
  const category = params.category?.trim() ?? "";
  const nights = params.nights?.trim() ?? "";
  const budget = params.budget?.trim() ?? "";
  const hotel = params.hotel?.trim() ?? "";
  const theme = params.theme?.trim() ?? "";
  const type = params.type?.trim() ?? "";
  const sort = params.sort?.trim() ?? "popular";
  const page = Math.max(1, Number(params.page) || 1);

  const where = {
    published: true,
    ...(state ? { state } : {}),
    ...(category ? { category } : {}),
    ...(hotel ? { hotelCategory: hotel } : {}),
    ...(theme ? { themes: { contains: theme } } : {}),
    ...(type ? { packageType: type } : {}),
    ...(nights === "0-3"
      ? { durationNights: { lte: 3 } }
      : nights === "4"
        ? { durationNights: 4 }
        : nights === "5-6"
          ? { durationNights: { gte: 5, lte: 6 } }
          : nights === "7+"
            ? { durationNights: { gte: 7 } }
            : {}),
    ...(budget === "0-20000"
      ? { basePrice: { lte: 20000 } }
      : budget === "20000-25000"
        ? { basePrice: { gt: 20000, lte: 25000 } }
        : budget === "25000-40000"
          ? { basePrice: { gt: 25000, lte: 40000 } }
          : budget === "40000+"
            ? { basePrice: { gt: 40000 } }
            : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q } },
            { location: { contains: q } },
            { state: { contains: q } },
            { summary: { contains: q } },
          ],
        }
      : {}),
  };

  const orderBy =
    sort === "price-asc"
      ? [{ basePrice: "asc" as const }]
      : sort === "price-desc"
        ? [{ basePrice: "desc" as const }]
        : sort === "duration"
          ? [{ durationDays: "desc" as const }]
          : [{ featured: "desc" as const }, { title: "asc" as const }];

  const [total, packages, stateGroups, categoryGroups, settings] = await Promise.all([
    prisma.package.count({ where }),
    prisma.package.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.package.groupBy({ by: ["state"], where: { published: true }, _count: { _all: true } }),
    prisma.package.groupBy({
      by: ["category"],
      where: { published: true, category: { not: null } },
      _count: { _all: true },
    }),
    getSettings(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const buildHref = (overrides: Record<string, string | number | undefined>) => {
    const sp = new URLSearchParams();
    const values = { q, state, category, nights, budget, hotel, theme, type, sort, page, ...overrides };
    for (const [key, value] of Object.entries(values)) {
      if (value !== undefined && value !== "" && !(key === "page" && value === 1)) {
        sp.set(key, String(value));
      }
    }
    const query = sp.toString();
    return query ? `/packages?${query}` : "/packages";
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
        <Link href="/" className="hover:text-brand-700">
          Home
        </Link>{" "}
        / <span className="text-slate-700">Packages</span>
      </nav>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Tour packages</h1>
          <p className="mt-1 text-sm text-slate-500">
            {total} package{total === 1 ? "" : "s"}
            {state ? ` in ${state}` : " across India"}
            {q ? ` matching “${q}”` : ""}
          </p>
        </div>
        <form action="/packages" className="flex w-full max-w-md gap-2">
          {state ? <input type="hidden" name="state" value={state} /> : null}
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <div className="relative flex-1">
            <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search destination…"
              aria-label="Search packages"
              className="input pl-9"
            />
          </div>
          <button type="submit" className="btn-primary">
            Search
          </button>
        </form>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link
          href={buildHref({ state: "", page: 1 })}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium transition",
            state
              ? "border-slate-300 bg-white text-slate-600 hover:border-brand-500"
              : "border-brand-700 bg-brand-700 text-white",
          )}
        >
          All states
        </Link>
        {stateGroups.map((group) => (
          <Link
            key={group.state}
            href={buildHref({ state: group.state, page: 1 })}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition",
              state === group.state
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-slate-300 bg-white text-slate-600 hover:border-brand-500",
            )}
          >
            {group.state} ({group._count._all})
          </Link>
        ))}
      </div>

      {categoryGroups.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href={buildHref({ category: "", page: 1 })}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition",
              category
                ? "border-slate-300 bg-white text-slate-600 hover:border-brand-500"
                : "border-brand-700 bg-brand-700 text-white",
            )}
          >
            All types
          </Link>
          {categoryGroups.map((group) =>
            group.category ? (
              <Link
                key={group.category}
                href={buildHref({ category: group.category, page: 1 })}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                  category === group.category
                    ? "border-brand-700 bg-brand-700 text-white"
                    : "border-slate-300 bg-white text-slate-600 hover:border-brand-500",
                )}
              >
                {group.category} ({group._count._all})
              </Link>
            ) : null,
          )}
        </div>
      ) : null}

      <form action="/packages" className="card mt-4 flex flex-wrap items-end gap-2 p-3">
        {q ? <input type="hidden" name="q" value={q} /> : null}
        {state ? <input type="hidden" name="state" value={state} /> : null}
        {category ? <input type="hidden" name="category" value={category} /> : null}
        <div className="min-w-32 flex-1">
          <label htmlFor="f-nights" className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Duration
          </label>
          <select id="f-nights" name="nights" defaultValue={nights} className="input py-1.5 text-xs">
            <option value="">Any</option>
            <option value="0-3">2-3 nights</option>
            <option value="4">4 nights</option>
            <option value="5-6">5-6 nights</option>
            <option value="7+">7+ nights</option>
          </select>
        </div>
        <div className="min-w-32 flex-1">
          <label htmlFor="f-budget" className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Budget / person
          </label>
          <select id="f-budget" name="budget" defaultValue={budget} className="input py-1.5 text-xs">
            <option value="">Any</option>
            <option value="0-20000">Under ₹20,000</option>
            <option value="20000-25000">₹20,000 - ₹25,000</option>
            <option value="25000-40000">₹25,000 - ₹40,000</option>
            <option value="40000+">Above ₹40,000</option>
          </select>
        </div>
        <div className="min-w-28 flex-1">
          <label htmlFor="f-hotel" className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Hotel
          </label>
          <select id="f-hotel" name="hotel" defaultValue={hotel} className="input py-1.5 text-xs">
            <option value="">Any</option>
            <option value="3">3 Star</option>
            <option value="4">4 Star</option>
            <option value="5">5 Star</option>
            <option value="MIXED">Mixed</option>
          </select>
        </div>
        <div className="min-w-32 flex-1">
          <label htmlFor="f-theme" className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Theme
          </label>
          <select id="f-theme" name="theme" defaultValue={theme} className="input py-1.5 text-xs">
            <option value="">Any</option>
            {["Honeymoon", "Family", "Adventure", "Pilgrimage", "Group", "Weekend"].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div className="min-w-28 flex-1">
          <label htmlFor="f-type" className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Type
          </label>
          <select id="f-type" name="type" defaultValue={type} className="input py-1.5 text-xs">
            <option value="">Any</option>
            <option value="FIT">Customisable</option>
            <option value="GROUP">Group</option>
          </select>
        </div>
        <div className="min-w-32 flex-1">
          <label htmlFor="f-sort" className="mb-1 block text-[10px] font-medium uppercase tracking-wide text-slate-500">
            Sort by
          </label>
          <select id="f-sort" name="sort" defaultValue={sort} className="input py-1.5 text-xs">
            <option value="popular">Popular</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="duration">Longest duration</option>
          </select>
        </div>
        <button type="submit" className="btn-primary px-4 py-2 text-xs">
          Apply filters
        </button>
        <Link href="/packages" className="btn-ghost px-3 py-2 text-xs">
          Reset
        </Link>
      </form>

      {packages.length === 0 ? (
        <div className="card mt-8 p-12 text-center">
          <p className="font-semibold text-slate-900">No packages found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try a different destination or{" "}
            <Link href="/enquiry" className="font-semibold text-brand-700 hover:underline">
              send us an enquiry
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => (
            <PackageCard key={pkg.id} {...pkg} phone={settings.phone} />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-2">
          {page > 1 ? (
            <Link href={buildHref({ page: page - 1 })} className="btn-outline px-3 py-2 text-xs">
              Previous
            </Link>
          ) : null}
          <span className="text-sm text-slate-500">
            Page {page} of {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={buildHref({ page: page + 1 })} className="btn-outline px-3 py-2 text-xs">
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
