import Link from "next/link";
import { MapPin, Clock } from "lucide-react";
import { formatINR } from "@/lib/utils";

type PackageCardProps = {
  slug: string;
  title: string;
  state: string;
  location: string;
  summary: string | null;
  coverImage: string | null;
  durationDays: number;
  durationNights: number;
  basePrice: number;
};

export function PackageCard(pkg: PackageCardProps) {
  return (
    <article className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={`/packages/${pkg.slug}`} className="block">
        <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-brand-700 to-brand-900">
          {pkg.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pkg.coverImage}
              alt={pkg.title}
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-brand-100">
              <MapPin size={40} aria-hidden />
            </div>
          )}
          <span className="absolute left-3 top-3 badge bg-white/95 text-brand-800">{pkg.state}</span>
        </div>
        <div className="p-4">
          <h3 className="text-base font-semibold text-slate-900 group-hover:text-brand-700">
            {pkg.title}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
            <MapPin size={13} aria-hidden /> {pkg.location}
          </p>
          {pkg.summary ? (
            <p className="mt-2 line-clamp-2 text-sm text-slate-600">{pkg.summary}</p>
          ) : null}
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Clock size={13} aria-hidden /> {pkg.durationDays}D / {pkg.durationNights}N
            </span>
            <span className="text-sm font-semibold text-slate-900">
              {pkg.basePrice > 0 ? (
                <>
                  from {formatINR(pkg.basePrice)}
                  <span className="text-xs font-normal text-slate-500"> /person</span>
                </>
              ) : (
                "On request"
              )}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
