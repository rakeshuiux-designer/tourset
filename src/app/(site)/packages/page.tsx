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
  searchParams: Promise<{ q?: string; state?: string; category?: string; page?: string }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const state = params.state?.trim() ?? "";
  const category = params.category?.trim() ?? "";
  const page = Math.max(1, Number(params.page) || 1);

  const where = {
    published: true,
    ...(state ? { state } : {}),
    ...(category ? { category } : {}),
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

  const [total, packages, stateGroups, categoryGroups, settings] = await Promise.all([
    prisma.package.count({ where }),
    prisma.package.findMany({
      where,
      orderBy: [{ featured: "desc" }, { title: "asc" }],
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
    const values = { q, state, category, page, ...overrides };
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
